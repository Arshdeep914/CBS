import { ApiError, requestEnvelope } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import type { ApiDevice, ApiEnvelope } from '@/api/types';
import type { ShopService } from '@/services/types';

/**
 * Device registration for push notifications (backend `api/Mobile/*`).
 *
 * Both calls need the signed-in customer's JWT — the API client adds it — so
 * they only run after sign-in. `deviceId` is the push token itself.
 *
 * Flow: ValidateDevice first —
 *   100 → this device is already registered, nothing more to do;
 *   148 "This device isn't registered." → RegisterDevice;
 *   anything else → error (retried on the next launch).
 */

const DEVICE_NOT_REGISTERED = 148;

/** Success is messageCode 100 (the swagger sample's `status: 100` is accepted too, just in case). */
function succeeded(envelope: ApiEnvelope<unknown> | null | undefined) {
  return !!envelope && (envelope.messageCode === 100 || envelope.status === 100);
}

function fail(envelope: ApiEnvelope<unknown> | null | undefined, fallback: string): never {
  throw new ApiError(envelope?.message || fallback, envelope?.messageCode ?? 0, envelope?.status ?? 0);
}

export const livePush: ShopService['push'] = {
  async register({ pushToken, platform, deviceName, osVersion, appVersion }) {
    const device: ApiDevice = { deviceId: pushToken, deviceName, platform, osVersion, appVersion, pushToken };

    const validation = await requestEnvelope<unknown>({ method: 'post', url: ENDPOINTS.MOBILE.VALIDATE_DEVICE, data: device });
    if (succeeded(validation)) {
      console.log('[push] device already registered with the backend');
      return;
    }
    if (validation?.messageCode !== DEVICE_NOT_REGISTERED) fail(validation, 'Device validation failed.');

    const registration = await requestEnvelope<unknown>({ method: 'post', url: ENDPOINTS.MOBILE.REGISTER_DEVICE, data: device });
    if (!succeeded(registration)) fail(registration, 'Device registration failed.');
    console.log('[push] device registered with the backend');
  },

  // The backend has no "remove device" endpoint yet; until it does, sign-out
  // can't unlink this phone server-side.
  async remove() {
    console.log('[push] no RemoveDevice endpoint yet — this phone stays registered after sign-out');
  },
};
