import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_VERSION,
  APP_BUILD_NUMBER,
  APP_VERSION_LABEL,
  SW_CACHE_PREFIX,
} from '../version';
import {
  SW_UPDATE_CHECK_INTERVAL_MS,
  getUpdateToastCopy,
  isValidHttpsUpdateUrl,
  shouldShowConfigUpdateNotice,
  dismissUpdateNoticeMessageId,
  isUpdateNoticeDismissed,
} from './appUpdate';
import { normalizeRemoteAppConfig } from '../firebase';

describe('Single version source & Service Worker cache name', () => {
  it('formats APP_VERSION_LABEL as "Version X.Y.Z (build N)" and embeds build version in SW_CACHE_PREFIX', () => {
    assert.match(APP_VERSION, /^\d+\.\d+\.\d+$/);
    assert.equal(typeof APP_BUILD_NUMBER, 'number');
    assert.ok(APP_BUILD_NUMBER >= 2);
    assert.equal(APP_VERSION_LABEL, `Version ${APP_VERSION} (build ${APP_BUILD_NUMBER})`);
    assert.equal(SW_CACHE_PREFIX, `kahani-ai-v${APP_VERSION}-build-${APP_BUILD_NUMBER}`);
    assert.equal(SW_UPDATE_CHECK_INTERVAL_MS, 30 * 60 * 1000);
  });
});

describe('Localized update toast copy', () => {
  it('returns language-specific update toast messages for Hinglish, Hindi, Bengali, Banglish, and English', () => {
    const hinglish = getUpdateToastCopy('Hinglish');
    assert.equal(hinglish.message, 'Naya version ready hai. Refresh karne ke liye tap karo');
    assert.equal(hinglish.buttonText, 'Refresh');

    const hindi = getUpdateToastCopy('Hindi');
    assert.ok(hindi.message.includes('नया वर्ज़न तैयार है'));

    const bengali = getUpdateToastCopy('Bengali');
    assert.ok(bengali.message.includes('নতুন ভার্সন'));

    const banglish = getUpdateToastCopy('Banglish');
    assert.ok(banglish.message.includes('Notun version'));

    const english = getUpdateToastCopy('English');
    assert.equal(english.message, 'New version is ready. Tap to refresh');
  });
});

describe('HTTPS URL validation for config update notice', () => {
  it('accepts valid https:// URLs and rejects http://, javascript:, data:, or malformed strings', () => {
    assert.equal(isValidHttpsUpdateUrl('https://play.google.com/store/apps/details?id=app.kahani'), true);
    assert.equal(isValidHttpsUpdateUrl('https://kahaniai.app/update'), true);
    assert.equal(isValidHttpsUpdateUrl('http://kahaniai.app/update'), false);
    assert.equal(isValidHttpsUpdateUrl('javascript:alert(1)'), false);
    assert.equal(isValidHttpsUpdateUrl('data:text/html,hello'), false);
    assert.equal(isValidHttpsUpdateUrl(''), false);
    assert.equal(isValidHttpsUpdateUrl(undefined), false);
    assert.equal(isValidHttpsUpdateUrl(null), false);
  });
});

describe('Per-user once-only dismissal for config/app update notice', () => {
  it('shows notice when enabled and hides it permanently for that user once messageId is dismissed', () => {
    const store: Record<string, string> = {};
    const mockStorage = {
      getItem: (k: string) => (k in store ? store[k] : null),
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
    };
    (globalThis as any).localStorage = mockStorage;

    const notice = {
      enabled: true,
      messageId: 'update_2026_12_b2',
      title: 'New Kahani AI Android Update',
      message: 'Faster stories and new voice modes are available now.',
      buttonText: 'Get Update',
      url: 'https://play.google.com/store/apps/details?id=app.kahaniai',
    };

    assert.equal(shouldShowConfigUpdateNotice(notice, 'user_123'), true);
    assert.equal(isUpdateNoticeDismissed('update_2026_12_b2', 'user_123'), false);

    dismissUpdateNoticeMessageId('update_2026_12_b2', 'user_123');
    assert.equal(isUpdateNoticeDismissed('update_2026_12_b2', 'user_123'), true);
    assert.equal(shouldShowConfigUpdateNotice(notice, 'user_123'), false);

    // A different user has not dismissed it yet
    assert.equal(shouldShowConfigUpdateNotice(notice, 'user_456'), true);

    // A new messageId shows for user_123
    assert.equal(
      shouldShowConfigUpdateNotice({ ...notice, messageId: 'update_2026_12_b3' }, 'user_123'),
      true
    );

    // Disabled notice never shows
    assert.equal(
      shouldShowConfigUpdateNotice({ ...notice, enabled: false, messageId: 'update_new' }, 'user_123'),
      false
    );
  });
});

describe('normalizeRemoteAppConfig update object & remote controls', () => {
  it('parses optional config/app update object while keeping maintenance, banner, popup, and feature switches working', () => {
    const normalized = normalizeRemoteAppConfig({
      maintenanceMode: true,
      maintenanceMessage: 'Upgrading servers',
      announcementBannerEnabled: true,
      announcementBanner: 'Happy Festive Week!',
      popupEnabled: true,
      popupTitle: 'Special Event',
      popupMessage: 'Enjoy free bonus coins today!',
      features: {
        chat: true,
        voiceCall: false,
        natok: true,
      },
      update: {
        enabled: true,
        messageId: 'msg_99',
        title: 'Update Available',
        message: 'Download the latest version from Play Store.',
        buttonText: 'Open Store',
        url: 'https://play.google.com/store/apps/details?id=app.kahani',
      },
    });

    assert.equal(normalized.maintenanceMode, true);
    assert.equal(normalized.maintenanceMessage, 'Upgrading servers');
    assert.equal(normalized.announcementBannerEnabled, true);
    assert.equal(normalized.announcementBanner, 'Happy Festive Week!');
    assert.equal(normalized.popupEnabled, true);
    assert.equal(normalized.popupTitle, 'Special Event');
    assert.equal(normalized.popupMessage, 'Enjoy free bonus coins today!');
    assert.equal(normalized.features.chat, true);
    assert.equal(normalized.features.voiceCall, false);
    assert.equal(normalized.features.natok, true);

    assert.deepEqual(normalized.update, {
      enabled: true,
      messageId: 'msg_99',
      title: 'Update Available',
      message: 'Download the latest version from Play Store.',
      buttonText: 'Open Store',
      url: 'https://play.google.com/store/apps/details?id=app.kahani',
    });
  });
});
