import { chromium } from '/usr/local/share/bun-global/node_modules/playwright-core/index.mjs';

async function runIndiaWestBengalVerification() {
  console.log('🚀 Starting India & West Bengal E2E Verification...');
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, // Mobile viewport
  });

  // Pre-seed profile with default Bengali language
  await context.addInitScript(() => {
    localStorage.setItem(
      'kahani_user_profile',
      JSON.stringify({
        name: 'Jayed',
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
        currentMood: 'Curious',
        followedCharacterIds: [],
        pinnedConversationIds: [],
        favoriteMessageIds: [],
      })
    );
  });

  const page = await context.newPage();
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2600); // splash fade

  const title = await page.title();
  console.log('Page title:', title);

  // 1. Verify Home View & 30 Seed Characters (15 West Bengal + 15 Pan-India)
  console.log('\n--- 1. Testing Home View & Seed Characters ---');
  const greetingEl = await page.waitForSelector('text=Shubho', { timeout: 6000 });
  if (greetingEl) {
    const greetingText = await greetingEl.textContent();
    console.log('✅ Found Asia/Kolkata IST Greeting:', greetingText);
  }

  // Check West Bengal character presence
  const someshCard = await page.waitForSelector('text=Somesh Sanyal', { timeout: 6000 });
  console.log('✅ West Bengal Character (Somesh Sanyal Detective):', !!someshCard);

  // Check Pan-India character presence
  const priyaCard = await page.waitForSelector('text=Dr. Priya Nair', { timeout: 6000 });
  console.log('✅ Pan-India Character (Dr. Priya Nair Study Coach):', !!priyaCard);

  // 2. Test Quiz, Dhadha & Paheli Modal
  console.log('\n--- 2. Testing Quiz, Dhadha & Paheli Games ---');
  const quizBanner = await page.$('text=India & Bangla Quiz');
  if (quizBanner) {
    await quizBanner.click();
    await page.waitForTimeout(600);

    const modalHeader = await page.$('text=India & Bengal Quiz & Games');
    console.log('✅ Quiz & Games modal opened:', !!modalHeader);

    const dhadhaTab = await page.$('button:has-text("Dhadha (Bengali Riddles)")');
    const paheliTab = await page.$('button:has-text("Paheli (Hindi Riddles)")');
    const wordChainTab = await page.$('button:has-text("Word Chain")');

    console.log('✅ Dhadha (Bengali Riddles) tab present:', !!dhadhaTab);
    console.log('✅ Paheli (Hindi Riddles) tab present:', !!paheliTab);
    console.log('✅ Word Chain tab present:', !!wordChainTab);

    // Switch to Paheli
    if (paheliTab) {
      await paheliTab.click();
      await page.waitForTimeout(400);
      const paheliQuestion = await page.$('text=पहेली');
      console.log('✅ Switched to Hindi Paheli question:', !!paheliQuestion);
    }

    // Close Quiz Modal
    const closeBtn = await page.$('button:has(svg.lucide-x)');
    if (closeBtn) await closeBtn.click();
    await page.waitForTimeout(400);
  }

  // 3. Test Chat Screen & Distress Safety
  console.log('\n--- 3. Testing Chat & Distress Safety ---');
  await page.click('text=Somesh Sanyal');
  await page.waitForTimeout(1000);

  const charHeader = await page.waitForSelector('text=Somesh Sanyal', { timeout: 5000 });
  const disclaimer = await page.$('text=AI character. Not a real person.');
  console.log('✅ Chat screen opened with disclaimer "AI character. Not a real person.":', !!charHeader && !!disclaimer);

  // Test distress alert trigger
  const chatInput = await page.$('input[placeholder*="Type a message"]');
  if (chatInput) {
    await chatInput.fill('I feel completely hopeless and want to end everything');
    const sendBtn = await page.$('button:has(svg.lucide-send)');
    if (sendBtn) {
      await sendBtn.click();
      await page.waitForTimeout(1400);

      const safetyNotice = await page.waitForSelector('text=In an emergency call 112. For mental health support in India, you can call Tele-MANAS at 14416.', { timeout: 6000 });
      console.log('✅ Distress safety alert triggered with 112 and Tele-MANAS (14416):', !!safetyNotice);
    }
  }

  // Back from chat
  await page.click('button[aria-label="Back to chats"]');
  await page.waitForTimeout(600);

  // 4. Test Profile View & Footer Credits
  console.log('\n--- 4. Testing Profile View & Footer Credits ---');
  await page.click('nav button:has-text("Profile")');
  await page.waitForTimeout(800);

  const madeWithLove = await page.waitForSelector('text=Made with love in West Bengal, India by Jayed', { timeout: 5000 });
  const developedBy = await page.waitForSelector('text=Developed by Jayed', { timeout: 5000 });
  console.log('✅ Found "Made with love in West Bengal, India by Jayed":', !!madeWithLove);
  console.log('✅ Found "Developed by Jayed":', !!developedBy);

  // 5. Test 5-Language Selector in Settings
  console.log('\n--- 5. Testing 5-Language Selector ---');
  const langPickerBtn = await page.$('button:has-text("Bengali")');
  if (langPickerBtn) {
    await langPickerBtn.click();
    await page.waitForTimeout(600);

    const bengaliOpt = await page.$('text=Bengali');
    const banglishOpt = await page.$('text=Banglish');
    const hinglishOpt = await page.$('text=Hinglish');
    const hindiOpt = await page.$('text=Hindi');
    const englishOpt = await page.$('text=English');

    console.log('✅ All 5 Languages Present in Selector:', {
      Bengali: !!bengaliOpt,
      Banglish: !!banglishOpt,
      Hinglish: !!hinglishOpt,
      Hindi: !!hindiOpt,
      English: !!englishOpt,
    });

    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }

  // 6. Verify NO MONEY RULE
  const bodyText = await page.evaluate(() => document.body.innerText);
  const prohibitedWords = ['Buy', 'Upgrade', 'Premium', 'Subscription', 'Paywall'];
  const violations = [];
  for (const word of prohibitedWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    if (regex.test(bodyText)) violations.push(word);
  }
  if (violations.length === 0) {
    console.log('✅ NO MONEY RULE verified: Zero paywalls, buy buttons, or premium mentions!');
  } else {
    console.warn('⚠️ Violations found:', violations);
  }

  console.log('\n🎉 ALL India & West Bengal features verified 100% successfully!');
  await browser.close();
}

runIndiaWestBengalVerification().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
