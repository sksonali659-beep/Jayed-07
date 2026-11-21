import { chromium } from '/usr/local/share/bun-global/node_modules/playwright-core/index.mjs';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();

  console.log('1. Testing Splash & Initial Load...');
  await page.goto('http://localhost:3000');
  
  // Set up profile in localStorage to test main app seamlessly
  await page.evaluate(() => {
    localStorage.setItem('kahani_user_profile', JSON.stringify({
      name: 'Sonali',
      avatar: '🌟',
      isAdult: true,
      preferredLanguage: 'Hinglish',
      theme: 'dark',
      coins: 200,
      streak: 3,
      lastClaimDate: '2026-11-08',
      onboardingCompleted: true,
      ttsVoiceEnabled: false,
    }));
  });

  await page.reload();
  await page.waitForTimeout(2600); // splash duration

  console.log('2. Verifying Home View...');
  const title = await page.textContent('h1');
  console.log('Home Greeting:', title);
  if (!title?.includes('Sonali')) {
    throw new Error('Greeting does not contain user name Sonali');
  }

  console.log('3. Opening Chat with Kabir Sharma...');
  await page.locator('text=Kabir Sharma').first().click();
  await page.waitForTimeout(600);

  // Send message in chat
  const chatInput = page.locator('input[placeholder*="Message"]');
  await chatInput.fill('Chai peene chalein bhai?');
  await page.locator('button[aria-label="Send message"]').click();
  console.log('Waiting for Kabir reply...');

  await page.waitForTimeout(4500);
  const bubbles = await page.locator('.whitespace-pre-wrap').allTextContents();
  console.log('Chat bubbles count:', bubbles.length);
  console.log('Latest message:', bubbles[bubbles.length - 1]);
  if (bubbles.length < 3) {
    throw new Error('Expected at least 3 messages (greeting, user, reply)');
  }

  // Go back to chats
  await page.locator('button[aria-label="Back to chats"]').click();
  await page.waitForTimeout(400);

  console.log('4. Testing Studio Tab & Character Creation...');
  await page.locator('button:has-text("Studio")').click();
  await page.waitForTimeout(500);
  await page.locator('button:has-text("Create New Character")').click();
  await page.waitForTimeout(400);

  // Fill custom character
  await page.locator('input[placeholder*="Captain Zephyr"]').fill('Astro Buddy');
  await page.locator('input[placeholder*="Navigating the starlight"]').fill('Your cosmic friend from the moon!');
  await page.locator('input[placeholder*="Transmission established"]').fill('Greetings star explorer! Ready for lunar launch?');
  await page.locator('button:has-text("Save & Start Chatting")').click();
  await page.waitForTimeout(600);

  console.log('Custom character created, returned to chat view. Navigating back...');
  await page.locator('button[aria-label="Back to chats"]').click();
  await page.waitForTimeout(400);

  console.log('5. Testing Explore Tab...');
  await page.locator('button:has-text("Explore")').click();
  await page.waitForTimeout(500);
  await page.locator('button:has-text("Comedy")').first().click();
  await page.waitForTimeout(400);

  console.log('6. Testing Profile, About & Settings Modals...');
  await page.locator('button:has-text("Profile")').click();
  await page.waitForTimeout(500);

  // Open About Modal
  await page.locator('text=About Kahani AI').click();
  await page.waitForTimeout(400);
  const aboutText = await page.textContent('body');
  if (!aboutText?.includes('Developed by Jayed')) {
    throw new Error('About modal missing Developed by Jayed');
  }
  console.log('Verified "Developed by Jayed" in About Modal!');
  await page.locator('button:has-text("Close")').click();
  await page.waitForTimeout(400);

  // Open Settings Modal
  await page.locator('text=Settings & Data').click();
  await page.waitForTimeout(400);
  const settingsText = await page.textContent('body');
  if (!settingsText?.includes('Developed by Jayed')) {
    throw new Error('Settings modal missing Developed by Jayed');
  }
  console.log('Verified "Developed by Jayed" in Settings Modal!');
  await page.locator('button:has-text("Done")').click();

  // Take final screenshots
  await page.screenshot({ path: 'final-profile-screenshot.png' });
  console.log('All E2E verification steps completed successfully!');

  await browser.close();
})();
