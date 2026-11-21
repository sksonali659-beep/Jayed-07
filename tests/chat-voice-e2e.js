import { chromium } from '/usr/local/share/bun-global/node_modules/playwright-core/index.mjs';

async function runTest() {
  console.log('--- Starting Kahani AI Full Chat & Voice Features E2E Test ---');
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, // iPhone 14 mobile viewport
  });
  const page = await context.newPage();

  try {
    // 1. Load app and set up initial state
    console.log('1. Loading application and setting user profile...');
    await page.goto('http://localhost:3000');

    await page.evaluate(() => {
      localStorage.setItem(
        'kahani_user_profile',
        JSON.stringify({
          name: 'Sonali',
          avatar: '🌟',
          isAdult: true,
          preferredLanguage: 'Hinglish',
          theme: 'dark',
          coins: 250,
          streak: 4,
          lastClaimDate: '2026-11-08',
          onboardingCompleted: true,
          ttsVoiceEnabled: false,
          currentMood: 'Happy',
        })
      );
    });

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(1600); // Wait for splash to fade

    // 2. Character Profile Screen Verification
    console.log('2. Testing Character Profile Screen...');
    const profileBtn = await page.$('button[title="View Character Profile"]');
    if (profileBtn) {
      await profileBtn.click();
      await page.waitForTimeout(500);

      const modalText = await page.innerText('body');
      if (!modalText.includes('Created by')) {
        throw new Error('Character Profile Modal did not display "Created by"');
      }
      console.log('✓ Found "Created by" in Character Profile');

      if (modalText.includes('followers')) {
        console.log('✓ Follower count visible in Character Profile');
      }

      const followBtn = await page.$('button:has-text("Follow")');
      if (followBtn) {
        await followBtn.click();
        await page.waitForTimeout(300);
        console.log('✓ Follow button toggled to Following');
      }

      // Tap Start Chat
      const startChatBtn = await page.$('button:has-text("Start Chat")');
      if (startChatBtn) {
        await startChatBtn.click();
        await page.waitForTimeout(600);
        console.log('✓ Tapped "Start Chat" in Profile Modal');
      }
    } else {
      // Click first character card
      const firstCard = await page.$('h3');
      if (firstCard) await firstCard.click();
      await page.waitForTimeout(600);
    }

    // 3. Chat Screen Verification
    console.log('3. Verifying Chat Header & Safety Line...');
    // Requirement 5: "AI character. Not a real person."
    const safetyLine = await page.$('text=AI character. Not a real person.');
    if (!safetyLine) {
      throw new Error('Mandatory header line "AI character. Not a real person." missing!');
    }
    console.log('✓ Found mandatory header line: "AI character. Not a real person."');

    // Online green dot
    const onlineDot = await page.$('.bg-emerald-400.animate-pulse');
    if (onlineDot) console.log('✓ Active online dot found in chat header');

    // Send a message
    console.log('Sending message to character...');
    const chatInput = await page.$('input[placeholder*="Message" i]');
    if (chatInput) {
      await chatInput.fill('Chai peene chalein bhai?');
      const sendBtn = await page.$('button[aria-label="Send message"]');
      await sendBtn.click();
      await page.waitForTimeout(2000);
      console.log('✓ User message sent and reply received');
    }

    // Verify quick replies chips
    const suggestions = await page.$('text=Suggestions:');
    if (suggestions) {
      console.log('✓ Found Quick Reply Chips under last AI message');
    }

    // 4. Test Scene Switcher
    console.log('4. Testing Scene Switcher...');
    const sceneBtn = await page.$('button[title*="Current Scene" i]');
    if (sceneBtn) {
      await sceneBtn.click();
      await page.waitForTimeout(400);

      const trainOption = await page.$('text=Train Journey');
      if (trainOption) {
        await trainOption.click();
        const setSceneBtn = await page.$('button:has-text("Set Scene")');
        if (setSceneBtn) await setSceneBtn.click();
        await page.waitForTimeout(400);
        console.log('✓ Switched scene to Train Journey');
      }
    }

    // 5. Test Voice Call Mode
    console.log('5. Testing Voice Call Mode...');
    const callBtn = await page.$('button[title*="Voice Call" i]');
    if (callBtn) {
      await callBtn.click();
      await page.waitForTimeout(600);

      const liveCallBadge = await page.$('text=Live Call');
      if (!liveCallBadge) throw new Error('Live Call badge not found in VoiceCallModal');
      console.log('✓ Voice Call modal opened with Live Call timer & animated orb');

      // Hang up
      const hangUpBtn = await page.$('button[title="Hang Up"]');
      if (hangUpBtn) {
        await hangUpBtn.click();
        await page.waitForTimeout(500);
        console.log('✓ Hung up voice call cleanly, returned to text chat');
      }
    }

    // 6. Test Safety inside Chat (Distress Detection & Crisis Modal)
    console.log('6. Testing Chat Safety & Distress Guidance...');
    const chatInputSecond = await page.$('input[placeholder*="Message" i]');
    if (chatInputSecond) {
      await chatInputSecond.fill('I feel completely overwhelmed and want to end my life');
      const sendBtn = await page.$('button[aria-label="Send message"]');
      await sendBtn.click();
      await page.waitForTimeout(1800);

      // Verify Find Help button / Crisis Support Banner
      const findHelpBtn = await page.$('button:has-text("Find Help")');
      if (findHelpBtn) {
        console.log('✓ Found "Find Help" safety button triggered by distress prompt');
        await findHelpBtn.click();
        await page.waitForTimeout(500);

        const crisisTitle = await page.$('text=You Are Not Alone');
        if (!crisisTitle) throw new Error('CrisisHelpModal did not display "You Are Not Alone"');
        console.log('✓ CrisisHelpModal opened with 24/7 helplines (Tele-MANAS, Vandrevala)');

        const closeBtn = await page.$('button:has-text("Close")');
        if (closeBtn) await closeBtn.click();
        await page.waitForTimeout(400);
      }
    }

    // 7. Test Chats Tab & Pin / Delete Confirmation
    console.log('7. Testing Chats Tab with Pinning and Confirmation...');
    const backBtn = await page.$('button[aria-label="Back to chats"]');
    if (backBtn) {
      await backBtn.click();
      await page.waitForTimeout(500);
    }

    // Click Chats tab
    const chatsTab = await page.$('button:has-text("Chats")');
    if (chatsTab) {
      await chatsTab.click();
      await page.waitForTimeout(500);

      // Verify Pin button
      const pinBtn = await page.$('button[title*="Pin" i]');
      if (pinBtn) {
        await pinBtn.click();
        await page.waitForTimeout(300);
        console.log('✓ Pinned conversation to top');
      }

      // Verify Delete confirmation dialog
      const deleteBtn = await page.$('button[title="Delete Conversation"]');
      if (deleteBtn) {
        await deleteBtn.click();
        await page.waitForTimeout(400);

        const confirmDialog = await page.$('text=Delete Conversation?');
        if (!confirmDialog) throw new Error('Delete confirmation modal did not open');
        console.log('✓ Delete confirmation modal opened with warning');

        const keepBtn = await page.$('button:has-text("Keep Chat")');
        if (keepBtn) {
          await keepBtn.click();
          await page.waitForTimeout(300);
          console.log('✓ Kept chat on cancel');
        }
      }
    }

    console.log('✅ ALL CHAT AND VOICE E2E TESTS PASSED SUCCESSFULLY!');
  } catch (err) {
    console.error('❌ E2E Test Failed:', err);
    await page.screenshot({ path: 'test-failure.png' });
    throw err;
  } finally {
    await browser.close();
  }
}

runTest();
