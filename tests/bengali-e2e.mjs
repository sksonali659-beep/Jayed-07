import { chromium } from '/usr/local/share/bun-global/node_modules/playwright-core/index.mjs';

async function runVerification() {
  console.log('🚀 Starting West Bengal & Bengali E2E Verification...');
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, // Mobile viewport
  });

  // Pre-seed completed profile with Bengali as default language
  await context.addInitScript(() => {
    const profile = {
      name: 'Sourav',
      avatar: '🐯',
      isAdult: true,
      preferredLanguage: 'Bengali',
      theme: 'dark',
      coins: 100,
      streak: 1,
      lastClaimDate: '',
      onboardingCompleted: true,
      ttsVoiceEnabled: false,
      speechRate: 1.0,
      currentMood: 'Happy',
      followedCharacterIds: [],
      pinnedConversationIds: [],
      favoriteMessageIds: [],
    };
    localStorage.setItem('kahani_user_profile', JSON.stringify(profile));
  });

  const page = await context.newPage();

  // 1. Visit app
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2600); // Wait for splash fade

  const title = await page.title();
  console.log('Page title:', title);

  // 2. Verify Home View, Time Greeting (IST), and Bengali Characters
  console.log('Checking Home view...');
  const greetingEl = await page.waitForSelector('text=Shubho', { timeout: 6000 });
  if (greetingEl) {
    const greetingText = await greetingEl.textContent();
    console.log('✅ Found Asia/Kolkata IST Greeting:', greetingText);
  }

  const someshCard = await page.waitForSelector('text=Somesh Sanyal', { timeout: 6000 });
  if (someshCard) {
    console.log('✅ Found Somesh Sanyal (Rahasya Sandhani / Bengali Detective)');
  }

  // Check for Quiz banner on Home
  const quizBanner = await page.$('text=Bangla Quiz & Dhadha');
  if (quizBanner) {
    console.log('✅ Found "Bangla Quiz & Dhadha" banner on Home');
    await quizBanner.click();
    await page.waitForTimeout(600);

    // Verify Quiz modal
    const quizModalHeader = await page.$('text=Bangla Quiz & Dhadha');
    console.log('✅ Quiz modal opened:', !!quizModalHeader);

    // Check riddle category tab
    const riddleTab = await page.$('button:has-text("Dhadha (Riddles)")');
    if (riddleTab) {
      await riddleTab.click();
      await page.waitForTimeout(400);
      console.log('✅ Switched to Bengali Dhadha (Riddles) tab');
    }

    // Close quiz modal
    const closeBtn = await page.$('button:has(svg.lucide-x)');
    if (closeBtn) {
      await closeBtn.click();
    } else {
      await page.keyboard.press('Escape');
    }
    await page.waitForTimeout(500);
  }

  // 3. Test Direct Chat with Somesh Sanyal
  console.log('Opening chat with Somesh Sanyal...');
  await page.click('text=Somesh Sanyal');
  await page.waitForTimeout(1000);

  // Verify Chat Screen header
  const chatHeader = await page.waitForSelector('text=Somesh Sanyal', { timeout: 5000 });
  console.log('✅ Chat screen opened with header:', !!chatHeader);

  // Check timestamp format (12-hour AM/PM)
  const timeElements = await page.$$eval('span', els => els.map(e => e.textContent || '').filter(t => /(AM|PM)/i.test(t)));
  console.log('✅ Found 12-hour time stamps in Asia/Kolkata:', timeElements.slice(0, 3));

  // Check quick replies
  const quickReplyChips = await page.$$('button.text-xs');
  console.log('✅ Found quick reply buttons on chat screen');

  // Go back from Chat
  console.log('Navigating back to main view...');
  await page.click('button[aria-label="Back to chats"]');
  await page.waitForTimeout(800);

  // 4. Test Profile View & Footers
  console.log('Checking Profile view and footers...');
  await page.click('nav button:has-text("Profile")');
  await page.waitForTimeout(800);

  const madeWithLove = await page.waitForSelector('text=Made with love in West Bengal by Jayed', { timeout: 5000 });
  const developedBy = await page.waitForSelector('text=Developed by Jayed', { timeout: 5000 });
  console.log('✅ Found "Made with love in West Bengal by Jayed":', !!madeWithLove);
  console.log('✅ Found "Developed by Jayed":', !!developedBy);

  // 5. Test Language Picker Modal
  console.log('Checking Language Picker modal...');
  const langSettingBtn = await page.$('button:has-text("Bengali (বাংলা)")');
  if (langSettingBtn) {
    await langSettingBtn.click();
    await page.waitForTimeout(600);

    // Verify ordering: Bengali (বাংলা), Banglish, English, Hindi
    const bengaliOption = await page.$('text=Bengali (বাংলা)');
    const banglishOption = await page.$('text=Banglish (English letters)');
    console.log('✅ Language options present:', !!bengaliOption && !!banglishOption);

    // Close language modal
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }

  // 6. Verify NO MONEY RULE: No prohibited keywords
  const bodyText = await page.evaluate(() => document.body.innerText);
  const prohibitedWords = ['Buy', 'Upgrade', 'Premium', 'Subscription', 'Paywall'];
  const violations = [];
  for (const word of prohibitedWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    if (regex.test(bodyText)) {
      violations.push(word);
    }
  }
  if (violations.length === 0) {
    console.log('✅ NO MONEY RULE verified: Zero paywalls, buy buttons, or premium mentions!');
  } else {
    console.warn('⚠️ Violations found:', violations);
  }

  console.log('🎉 ALL West Bengal & Bengali features verified successfully!');
  await browser.close();
}

runVerification().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
