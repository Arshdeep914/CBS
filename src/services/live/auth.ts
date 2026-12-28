import { ApiError, requestEnvelope } from '@/api/client';
import { endServerSession } from '@/api/session';
import { ENDPOINTS } from '@/api/endpoints';
import { MESSAGE_CODE, MOBILE_SIGN_IN_CODE, type ApiEnvelope, type ApiMobileSession, type ApiOtpSent } from '@/api/types';
import { postingDate } from '@/api/timestamp';
import type { OtpSent, ShopService } from '@/services/types';

/**
 * Sign in / sign up with a mobile number and a WhatsApp OTP
 * (MarketplaceCustomerMobileSignIn). Every answer is HTTP 200; the outcome is
 * the envelope's messageCode, and its message is safe to show as it is.
 */

function refused(envelope: ApiEnvelope<unknown> | undefined, fallback: string): never {
  throw new ApiError(envelope?.message || fallback, envelope?.messageCode ?? 0, envelope?.status ?? 0, envelope?.data ?? null);
}

function toOtpSent(envelope: ApiEnvelope<ApiOtpSent>): OtpSent {
  const data = envelope.data;
  if (!data?.token) refused(envelope, 'The OTP could not be sent. Please try again.');
  return {
    token: data.token,
    maskedMobile: data.maskedMobileNo ?? '',
    isNewCustomer: !!data.isNewCustomer,
    customerName: data.customerName ?? null,
    expiresInSeconds: data.expiresInSeconds || 300,
    resendAfterSeconds: data.resendAfterSeconds || 60,
    message: envelope.message,
  };
}

export const liveAuth: ShopService['auth'] = {
  async requestOtp(mobile) {
    const envelope = await requestEnvelope<ApiOtpSent | { mobileNo?: string }>({
      method: 'post',
      url: ENDPOINTS.MOBILE_SIGN_IN.REQUEST_OTP,
      data: { mobileNo: mobile },
    });
    if (envelope?.messageCode === MOBILE_SIGN_IN_CODE.CUSTOMER_NOT_FOUND) {
      const normalised = (envelope.data as { mobileNo?: string } | null)?.mobileNo;
      return { notFound: true, mobile: normalised || mobile };
    }
    if (envelope?.messageCode !== MESSAGE_CODE.SUCCESS) refused(envelope, 'The OTP could not be sent. Please try again.');
    return toOtpSent(envelope as ApiEnvelope<ApiOtpSent>);
  },

  async register({ mobile, name, email }) {
    const envelope = await requestEnvelope<ApiOtpSent>({
      method: 'post',
      url: ENDPOINTS.MOBILE_SIGN_IN.REGISTER,
      data: { mobileNo: mobile, name, emailId: email || null },
    });
    if (envelope?.messageCode !== MESSAGE_CODE.SUCCESS) refused(envelope, 'The OTP could not be sent. Please try again.');
    return toOtpSent(envelope);
  },

  async verifyOtp({ mobile, token, otp }) {
    const envelope = await requestEnvelope<ApiMobileSession>({
      method: 'post',
      url: ENDPOINTS.MOBILE_SIGN_IN.VERIFY_OTP,
      data: { mobileNo: mobile, token, otp, postingDate: postingDate() },
    });
    if (envelope?.messageCode !== MESSAGE_CODE.SUCCESS) refused(envelope, 'That OTP didn’t work. Please try again.');
    const data = envelope.data;
    if (!data?.token || !data.userModel?.code) {
      throw new ApiError('The server sent back an unexpected sign-in response.');
    }
    const customer = data.customer;
    return {
      jwt: data.token,
      pksoftToken: data.pksoft_token ?? '',
      refreshToken: data.refreshToken || undefined,
      isNewCustomer: !!data.isNewCustomer,
      user: {
        code: data.userModel.code,
        name: customer?.name || data.userModel.name || '',
        email: customer?.emailId ?? '',
        mobile: customer?.mobileNo || mobile,
      },
    };
  },

  signOut: endServerSession,
};
