(function() {
  /* ================= GEMINI API CONFIGURATION ================= */
  var API_BASE_URL = "https://jmre-api.onrender.com";
  var MAX_GENERATIONS = 3;

  /* ================= RATE LIMIT HELPER FUNCTIONS ================= */
  function getGenerationCount() {
    return parseInt(sessionStorage.getItem('jmre_gen_count') || '0', 10);
  }

  function incrementGenerationCount() {
    var count = getGenerationCount() + 1;
    sessionStorage.setItem('jmre_gen_count', count.toString());
    return count;
  }

  /* ================= 1. QUESTION REGISTRY CONFIGURATION ================= */
  var STYLE_QUESTIONS_REGISTRY = {
    "Neighborhood Spotlight": [
      {
        label: "Which local business, hidden gem, or neighborhood are we featuring?",
        placeholder: "e.g., Killarney House Pub in Davidsonville, Downtown Annapolis Waterfront, or Quiet Waters Park...",
        optional: false
      },
      {
        label: "What makes this spot special or worth highlighting?",
        placeholder: "e.g., Best outdoor patio seating, incredible history, local favorite coffee, or great family atmosphere...",
        optional: false
      },
      {
        label: "Is there a specific angle or story you want to focus on?",
        placeholder: "e.g., Owner interview, top 3 things to do on a Saturday, or why locals love living within walking distance...",
        optional: true
      }
    ],
    "What’s New - Trending": [
      {
        label: "What specific topic, market trend, or real estate tip are we covering?",
        placeholder: "e.g., 2026 interest rate shift, 3 common buyer mistakes in MD, or home staging tips before listing...",
        optional: false
      },
      {
        label: "What key takeaway or action should viewers walk away with?",
        placeholder: "e.g., How to get pre-approved faster, why pricing strategy matters, or steps to lower closing costs...",
        optional: true
      },
      {
        label: "Is there anything specific we should include or avoid?",
        placeholder: "e.g., Mention VA loans specifically, avoid super technical jargon, keep it under 60 seconds...",
        optional: true
      }
    ],
    "Our Story": [
      {
        label: "Who are we featuring in this video?",
        placeholder: "e.g., Solo agent profile, whole team showcase, or client success story...",
        optional: false
      },
      {
        label: "What makes your approach unique or different from other agents?",
        placeholder: "e.g., Hyper-local Maryland expertise, white-glove staging included, 15+ years living in the community...",
        optional: false
      },
      {
        label: "What personality or vibe should this video project?",
        placeholder: "e.g., Warm & inviting, witty & fast-paced, highly professional & authoritative...",
        optional: true
      },
      {
        label: "Is there anything specific to include or avoid?",
        placeholder: "e.g., Include snippet about our community charity work, avoid mentioning awards...",
        optional: true
      }
    ],
    "The City Lifestyle": [
      {
        label: "Which city, town, or sub-market are we showcasing?",
        placeholder: "e.g., Annapolis, Bethesda, Frederick, Towson, or Columbia...",
        optional: false
      },
      {
        label: "What are the top reasons people love living or moving here?",
        placeholder: "e.g., Top-rated schools, waterfront dining, easy commute to DC, vibrant arts scene...",
        optional: false
      },
      {
        label: "Who is your primary target audience for this lifestyle feature?",
        placeholder: "e.g., Out-of-state relocators, growing families upgrading homes, young professionals...",
        optional: true
      },
      {
        label: "Is there anything specific to include or avoid?",
        placeholder: "e.g., Highlight local parks and dog-friendly spots, avoid heavy rush-hour traffic discussions...",
        optional: true
      }
    ]
  };

  /* ================= NAVIGATION HELPER ================= */
  function navigateToStep(hideElements, showElement) {
    if (Array.isArray(hideElements)) {
      hideElements.forEach(function(el) {
        if (el) el.classList.add('jmre-hidden');
      });
    } else if (hideElements) {
      hideElements.classList.add('jmre-hidden');
    }
    if (showElement) {
      showElement.classList.remove('jmre-hidden');
    }
  }

  /* ================= 2. AUTHENTICATION ENGINE ================= */
  var CORRECT_CODE = "JMRE2026";
  var authScreen = document.getElementById('jmre-auth-screen');
  var appContent = document.getElementById('jmre-app-content');
  var passInput = document.getElementById('jmre-passcode-input');
  var togglePassBtn = document.getElementById('jmre-toggle-pass-btn');
  var eyeHide = document.getElementById('jmre-eye-hide');
  var eyeShow = document.getElementById('jmre-eye-show');
  var enterBtn = document.getElementById('jmre-enter-btn');
  var errorMsg = document.getElementById('jmre-error-msg');

  if (togglePassBtn && passInput) {
    togglePassBtn.addEventListener('click', function() {
      var isPassword = passInput.getAttribute('type') === 'password';
      if (isPassword) {
        passInput.setAttribute('type', 'text');
        if (eyeHide) eyeHide.classList.add('jmre-hidden');
        if (eyeShow) eyeShow.classList.remove('jmre-hidden');
      } else {
        passInput.setAttribute('type', 'password');
        if (eyeShow) eyeShow.classList.add('jmre-hidden');
        if (eyeHide) eyeHide.classList.remove('jmre-hidden');
      }
    });
  }

  function checkSessionAuth() {
    if (sessionStorage.getItem('jmre_authorized') === 'true') {
      if (authScreen) authScreen.classList.add('jmre-hidden');
      if (appContent) appContent.classList.remove('jmre-hidden');
    }
  }

  function authenticate() {
    if (!passInput) return;
    var enteredValue = passInput.value.trim();
    if (enteredValue === CORRECT_CODE) {
      if (errorMsg) errorMsg.style.display = 'none';
      sessionStorage.setItem('jmre_authorized', 'true');
      
      if (authScreen) authScreen.classList.add('jmre-hidden');
      if (appContent) appContent.classList.remove('jmre-hidden');
    } else {
      if (errorMsg) errorMsg.style.display = 'block';
      passInput.style.borderColor = '#ff6b6b';
    }
  }

  if (enterBtn) {
    enterBtn.addEventListener('click', authenticate);
  }

  if (passInput) {
    passInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') authenticate();
    });
  }

  checkSessionAuth();

  /* ================= 3. CONFIGURATION ACCORDION ================= */
  var accordionBtn = document.getElementById('jmre-accordion-btn');
  var accordionContent = document.getElementById('jmre-accordion-content');

  if (accordionBtn && accordionContent) {
    accordionBtn.addEventListener('click', function() {
      var isOpen = accordionBtn.classList.toggle('is-open');
      if (isOpen) {
        accordionContent.style.maxHeight = accordionContent.scrollHeight + "px";
        accordionContent.style.marginTop = "4px";
      } else {
        accordionContent.style.maxHeight = "0px";
        accordionContent.style.marginTop = "0px";
      }
    });
  }

  /* ================= 4. SELECTION PARAMETER ENGINE ================= */
  var videoCountButtons = document.querySelectorAll('.jmre-video-count-btn');
  var topicCountButtons = document.querySelectorAll('.jmre-topic-count-btn');
  var dynamicSubtext = document.getElementById('jmre-dynamic-subtext');
  var stylesAllocationTitle = document.getElementById('jmre-styles-allocation-title');
  var step2Heading = document.getElementById('jmre-step2-heading');
  var step2Subtext = document.getElementById('jmre-step2-subtext');
  
  var selectedVideos = "4"; 
  var selectedTopics = "2";
  var selectedStyleNames = [];
  var collectedCustomizations = {};
  var lastGeneratedHtml = ""; 
  var rawGeneratedText = "";

  function updateMatrixLabels() {
    var videoPluralLabel = (selectedVideos === "1") ? "video" : "videos";
    var stylePluralLabel = (selectedTopics === "1") ? "style concept" : "style concepts";
    
    if (dynamicSubtext) dynamicSubtext.textContent = selectedVideos + " " + videoPluralLabel + " across " + selectedTopics + " styles concepts to choose from.";
    if (stylesAllocationTitle) stylesAllocationTitle.textContent = "Select your preferred styles for these " + selectedVideos + " videos:";
    
    if (step2Heading) step2Heading.innerHTML = "Pick <em>" + selectedTopics + " Styles</em>";
    if (step2Subtext) step2Subtext.textContent = selectedTopics + " " + stylePluralLabel + " selected";
    
    enforceStyleSelectionCap();
  }

  function enforceStyleSelectionCap() {
    var maxAllowed = parseInt(selectedTopics, 10);
    var activeCards = document.querySelectorAll('.jmre-style-card.is-active');
    
    if (activeCards.length > maxAllowed) {
      activeCards.forEach(function(card, idx) {
        if (idx >= maxAllowed) {
          card.classList.remove('is-active');
        }
      });
    }
  }

  videoCountButtons.forEach(function(btn) {
    btn.addEventListener('click', function() {
      var currentSelected = btn.parentNode.querySelector('.is-selected');
      if (currentSelected) currentSelected.classList.remove('is-selected');
      this.classList.add('is-selected');
      selectedVideos = this.getAttribute('data-value');
      updateMatrixLabels();
    });
  });

  topicCountButtons.forEach(function(btn) {
    btn.addEventListener('click', function() {
      var currentSelected = btn.parentNode.querySelector('.is-selected');
      if (currentSelected) currentSelected.classList.remove('is-selected');
      this.classList.add('is-selected');
      selectedTopics = this.getAttribute('data-value');
      updateMatrixLabels();
    });
  });

  var styleCards = document.querySelectorAll('.jmre-style-card');
  styleCards.forEach(function(card) {
    card.addEventListener('click', function() {
      var maxAllowed = parseInt(selectedTopics, 10);
      var activeCards = document.querySelectorAll('.jmre-style-card.is-active');

      if (this.classList.contains('is-active')) {
        this.classList.remove('is-active');
      } else {
        if (activeCards.length < maxAllowed) {
          this.classList.add('is-active');
        } else {
          alert("You can only choose " + maxAllowed + " style" + (maxAllowed > 1 ? "s" : "") + " based on your selection in Step 1.");
        }
      }
    });
  });

  /* ================= 5. STAGE NAVIGATION HANDLERS ================= */
  var viewStep1 = document.getElementById('jmre-view-step1');
  var viewStep2 = document.getElementById('jmre-view-step2');
  var viewStyle1 = document.getElementById('jmre-view-style1');
  var viewStyle2 = document.getElementById('jmre-view-style2');
  var viewStyle3 = document.getElementById('jmre-view-style3');
  var viewLineups = document.getElementById('jmre-view-lineups');

  var goStylesBtn = document.getElementById('jmre-go-styles-btn');
  var backToCountBtn = document.getElementById('jmre-back-to-count-btn');
  var continueBtn = document.getElementById('jmre-continue-btn');
  var backToStep2Btn = document.getElementById('jmre-back-to-step2-btn');
  var style1NextBtn = document.getElementById('jmre-style1-next-btn');
  var backToStyle1Btn = document.getElementById('jmre-back-to-style1-btn');
  var style2NextBtn = document.getElementById('jmre-style2-next-btn');
  var backToStyle2Btn = document.getElementById('jmre-back-to-style2-btn');
  var generateIdeasBtn = document.getElementById('jmre-generate-ideas-btn');
  var backToLineupBtn = document.getElementById('jmre-back-to-lineup-btn');

  if (goStylesBtn) {
    goStylesBtn.addEventListener('click', function() {
      navigateToStep(viewStep1, viewStep2);
    });
  }

  if (backToCountBtn) {
    backToCountBtn.addEventListener('click', function() {
      navigateToStep(viewStep2, viewStep1);
    });
  }

  if (continueBtn) {
    continueBtn.addEventListener('click', function() {
      var success = prepareCustomizationViews();
      if (success) {
        navigateToStep(viewStep2, viewStyle1);
      }
    });
  }

  if (backToStep2Btn) {
    backToStep2Btn.addEventListener('click', function() {
      navigateToStep(viewStyle1, viewStep2);
    });
  }

  if (style1NextBtn) {
    style1NextBtn.addEventListener('click', function() {
      if (selectedStyleNames.length === 1) {
        triggerGenerationPipeline();
      } else {
        navigateToStep(viewStyle1, viewStyle2);
      }
    });
  }

  if (backToStyle1Btn) {
    backToStyle1Btn.addEventListener('click', function() {
      navigateToStep(viewStyle2, viewStyle1);
    });
  }

  if (style2NextBtn) {
    style2NextBtn.addEventListener('click', function() {
      if (selectedStyleNames.length === 2) {
        triggerGenerationPipeline();
      } else {
        navigateToStep(viewStyle2, viewStyle3);
      }
    });
  }

  if (backToStyle2Btn) {
    backToStyle2Btn.addEventListener('click', function() {
      navigateToStep(viewStyle3, viewStyle2);
    });
  }

  if (generateIdeasBtn) {
    generateIdeasBtn.addEventListener('click', function() {
      triggerGenerationPipeline();
    });
  }

  if (backToLineupBtn) {
    backToLineupBtn.addEventListener('click', function() {
      var targetView = viewStyle1;
      if (selectedStyleNames.length === 3) {
        targetView = viewStyle3;
      } else if (selectedStyleNames.length === 2) {
        targetView = viewStyle2;
      }
      navigateToStep(viewLineups, targetView);
    });
  }

  /* ================= 6. ACTION BUTTON HANDLERS (COPY & REWRITE) ================= */
  var copyBtn = document.getElementById('jmre-copy-btn');
  var rewriteBtn = document.getElementById('jmre-rewrite-btn');

  var copySvgIcon = '<svg class="jmre-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 6px; vertical-align: middle;"><rect x="9" y="9" width="13" height="13" rx="3" ry="3"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
  var checkSvgIcon = '<svg class="jmre-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 6px; vertical-align: middle;"><polyline points="20 6 9 17 4 12"></polyline></svg>';

  if (copyBtn) {
    copyBtn.addEventListener('click', async function() {
      var resultsContainer = document.getElementById('jmre-results-output');
      var textToCopy = rawGeneratedText || (resultsContainer ? resultsContainer.innerText : '');

      if (!textToCopy.trim()) {
        alert('No generated content available to copy.');
        return;
      }

      try {
        await navigator.clipboard.writeText(textToCopy);
      } catch (err) {
        var dummyTextArea = document.createElement('textarea');
        dummyTextArea.value = textToCopy;
        document.body.appendChild(dummyTextArea);
        dummyTextArea.select();
        document.execCommand('copy');
        document.body.removeChild(dummyTextArea);
      }

      copyBtn.innerHTML = checkSvgIcon + '<span>Copied!</span>';
      setTimeout(function() {
        copyBtn.innerHTML = copySvgIcon + '<span>Copy</span>';
      }, 2000);
    });
  }

  if (rewriteBtn) {
    rewriteBtn.addEventListener('click', function() {
      triggerGenerationPipeline();
    });
  }

  /* ================= 7. EMAIL MODAL HANDLER ================= */
  var openEmailModalBtn = document.getElementById('jmre-email-trigger-btn');
  var emailModal = document.getElementById('jmre-email-modal');
  var cancelEmailBtn = document.getElementById('jmre-close-email-modal-btn');
  var sendEmailForm = document.getElementById('jmre-send-email-form');
  var statusDiv = document.getElementById('jmre-email-status');

  if (openEmailModalBtn && emailModal) {
    openEmailModalBtn.addEventListener('click', function() {
      var agentNameInput = document.getElementById('jmre-agent-name');
      var sendNameInput = document.getElementById('jmre-send-agent-name');
      if (agentNameInput && sendNameInput && agentNameInput.value) {
        sendNameInput.value = agentNameInput.value;
      }

      if (statusDiv) statusDiv.style.display = 'none';
      emailModal.classList.remove('jmre-hidden');
    });
  }

  if (cancelEmailBtn && emailModal) {
    cancelEmailBtn.addEventListener('click', function() {
      emailModal.classList.add('jmre-hidden');
    });
  }

  if (sendEmailForm) {
    sendEmailForm.addEventListener('submit', async function(e) {
      e.preventDefault();

      var nameInput = document.getElementById('jmre-send-agent-name');
      var emailInput = document.getElementById('jmre-send-agent-email');
      var submitBtn = document.getElementById('jmre-submit-email-btn');

      var name = nameInput ? nameInput.value.trim() : '';
      var recipient = emailInput ? emailInput.value.trim() : '';

      if (!recipient || !recipient.includes('@')) {
        if (statusDiv) {
          statusDiv.style.display = 'block';
          statusDiv.style.color = '#f87171';
          statusDiv.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
          statusDiv.style.border = '1px solid rgba(239, 68, 68, 0.3)';
          statusDiv.innerText = 'Please enter a valid email address.';
        }
        return;
      }

      if (submitBtn) submitBtn.disabled = true;

      if (statusDiv) {
        statusDiv.style.display = 'block';
        statusDiv.style.color = '#93c5fd';
        statusDiv.style.backgroundColor = 'rgba(59, 130, 246, 0.1)';
        statusDiv.style.border = '1px solid rgba(59, 130, 246, 0.3)';
        statusDiv.innerText = 'Sending email...';
      }

      try {
        const response = await fetch(`${API_BASE_URL}/api/send-email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name,
            email: recipient,
            content: typeof lastGeneratedHtml !== 'undefined' ? lastGeneratedHtml : ''
          })
        });

        const data = await response.json();

        if (response.ok) {
          if (statusDiv) {
            statusDiv.style.color = '#4ade80';
            statusDiv.style.backgroundColor = 'rgba(34, 197, 94, 0.15)';
            statusDiv.style.border = '1px solid rgba(34, 197, 94, 0.3)';
            statusDiv.innerText = `Scripts successfully sent to ${recipient}! Check your inbox.`;
          }

          setTimeout(function() {
            emailModal.classList.add('jmre-hidden');
            if (emailInput) emailInput.value = '';
            if (submitBtn) submitBtn.disabled = false;
          }, 2500);

        } else {
          throw new Error(data.error || 'Failed to send email.');
        }
      } catch (err) {
        console.error("Email request error:", err);
        if (statusDiv) {
          statusDiv.style.color = '#f87171';
          statusDiv.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
          statusDiv.style.border = '1px solid rgba(239, 68, 68, 0.3)';
          statusDiv.innerText = `Error: ${err.message}`;
        }
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  /* ================= 8. FORM VALIDATION ENGINE ================= */
  function validateStepFields(containerId, buttonId) {
    var container = document.getElementById(containerId);
    var btn = document.getElementById(buttonId);
    if (!container || !btn) return;

    var requiredTextareas = container.querySelectorAll('textarea[data-required="true"]');
    
    var allValid = true;
    requiredTextareas.forEach(function(txt) {
      if (txt.value.trim() === '') {
        allValid = false;
      }
    });

    if (allValid) {
      btn.removeAttribute('disabled');
    } else {
      btn.setAttribute('disabled', 'disabled');
    }
  }

  /* ================= 9. DYNAMIC QUESTION RENDERER ================= */
  function renderStyleQuestions(styleName, containerId, buttonId) {
    var container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = "";

    var questions = STYLE_QUESTIONS_REGISTRY[styleName] || [
      {
        label: "What specific angle or focus should " + styleName + " feature?",
        placeholder: "Type your notes or details here...",
        optional: false
      }
    ];

    questions.forEach(function(q, index) {
      var wrap = document.createElement('div');
      wrap.className = 'jmre-field-wrap';

      var labelEl = document.createElement('label');
      labelEl.className = 'jmre-card-label';
      
      if (q.optional) {
        labelEl.innerHTML = (index + 1) + ". " + q.label + ' <span class="jmre-label-optional">(Optional — leave blank or put N/A)</span>';
      } else {
        labelEl.innerHTML = (index + 1) + ". " + q.label + ' <span class="jmre-label-required">*</span>';
      }

      var textareaEl = document.createElement('textarea');
      textareaEl.className = 'jmre-textarea';
      textareaEl.placeholder = q.placeholder;
      textareaEl.setAttribute('data-style-name', styleName);
      textareaEl.setAttribute('data-question-label', q.label);

      if (!q.optional) {
        textareaEl.setAttribute('data-required', 'true');
      }

      textareaEl.addEventListener('input', function() {
        validateStepFields(containerId, buttonId);
      });

      wrap.appendChild(labelEl);
      wrap.appendChild(textareaEl);
      container.appendChild(wrap);
    });

    validateStepFields(containerId, buttonId);
  }

  function buildSelectedStylesList() {
    selectedStyleNames = [];
    var activeCards = document.querySelectorAll('.jmre-style-card.is-active');
    activeCards.forEach(function(card) {
      selectedStyleNames.push(card.getAttribute('data-style'));
    });
  }

  function prepareCustomizationViews() {
    buildSelectedStylesList();
    var total = selectedStyleNames.length;

    if (total === 0) {
      alert("Please select at least 1 style to continue.");
      return false;
    }

    var style1Name = selectedStyleNames[0];
    var h1 = document.getElementById('jmre-style1-heading');
    if (h1) h1.innerHTML = style1Name + " <em>(1 of " + total + ")</em>";
    renderStyleQuestions(style1Name, 'jmre-style1-questions-container', 'jmre-style1-next-btn');

    var btn1 = document.getElementById('jmre-style1-next-btn');
    if (btn1) {
      var span1 = btn1.querySelector('span');
      if (span1) span1.textContent = (total === 1) ? "Generate ideas" : "Next Style";
    }

    if (total >= 2) {
      var style2Name = selectedStyleNames[1];
      var h2 = document.getElementById('jmre-style2-heading');
      if (h2) h2.innerHTML = style2Name + " <em>(2 of " + total + ")</em>";
      renderStyleQuestions(style2Name, 'jmre-style2-questions-container', 'jmre-style2-next-btn');

      var btn2 = document.getElementById('jmre-style2-next-btn');
      if (btn2) {
        var span2 = btn2.querySelector('span');
        if (span2) span2.textContent = (total === 2) ? "Generate ideas" : "Next Style";
      }
    }

    if (total >= 3) {
      var style3Name = selectedStyleNames[2];
      var h3 = document.getElementById('jmre-style3-heading');
      if (h3) h3.innerHTML = style3Name + " <em>(3 of " + total + ")</em>";
      renderStyleQuestions(style3Name, 'jmre-style3-questions-container', 'jmre-generate-ideas-btn');
    }

    return true;
  }

  function collectCustomizationData() {
    collectedCustomizations = {};
    var textareas = document.querySelectorAll('.jmre-textarea[data-style-name]');
    
    textareas.forEach(function(txt) {
      var style = txt.getAttribute('data-style-name');
      var label = txt.getAttribute('data-question-label');
      var val = txt.value.trim();

      if (!collectedCustomizations[style]) {
        collectedCustomizations[style] = [];
      }

      collectedCustomizations[style].push({
        question: label,
        answer: val || "N/A"
      });
    });
  }

  /* ================= 10. GEMINI AI GENERATION ENGINE ================= */
  async function triggerGenerationPipeline() {
    
    var currentCount = getGenerationCount();
    if (currentCount >= MAX_GENERATIONS) {
      alert("You have reached the maximum limit of 3 generations. Please wait 15 minutes before trying again.");
      return;
    }

    collectCustomizationData();

    var agentNameEl = document.getElementById('jmre-agent-name');
    var marketAreaEl = document.getElementById('jmre-market-area');
    var handleCtaEl = document.getElementById('jmre-handle-cta');
    var toneEl = document.getElementById('jmre-tone-select');
    var customNotesEl = document.getElementById('jmre-custom-style-notes');

    var agentName = agentNameEl ? agentNameEl.value.trim() : "Not provided";
    var marketArea = marketAreaEl ? marketAreaEl.value.trim() : "Not provided";
    var handleCta = handleCtaEl ? handleCtaEl.value.trim() : "Not provided";
    var tone = toneEl ? toneEl.value : "Professional";
    var customStyleNotes = customNotesEl ? customNotesEl.value.trim() : "None";

    var summaryContainer = document.getElementById('jmre-summary-breakdown');
    if (summaryContainer) {
      var summaryHTML = '';
      summaryHTML += '<div class="jmre-summary-item"><strong>Agent / Team:</strong> ' + agentName + '</div>';
      summaryHTML += '<div class="jmre-summary-item"><strong>Market / Area:</strong> ' + marketArea + '</div>';
      summaryHTML += '<div class="jmre-summary-item"><strong>Handle / CTA:</strong> ' + handleCta + '</div>';
      summaryHTML += '<div class="jmre-summary-item"><strong>Tone / Archetype:</strong> ' + tone + '</div>';
      summaryHTML += '<div class="jmre-summary-item"><strong>Total Videos Planned:</strong> ' + selectedVideos + ' videos across ' + selectedTopics + ' style concept(s)</div>';
      summaryHTML += '<div class="jmre-summary-item"><strong>Selected Styles:</strong> ' + selectedStyleNames.join(', ') + '</div>';
      
      summaryContainer.innerHTML = summaryHTML;
    }

    var resultsContainer = document.getElementById('jmre-results-output');
    if (resultsContainer) {
      resultsContainer.innerHTML = `
        <div class="jmre-loading-wrap">
          <div class="jmre-spinner"></div>
          <p style="margin-top: 12px; font-weight: 500;">Generating video ideas...</p>
        </div>
      `;
    }

    var actionGroup = document.getElementById('jmre-action-group');
    if (actionGroup) {
      actionGroup.classList.add('jmre-hidden');
    }

    navigateToStep([viewStyle1, viewStyle2, viewStyle3], document.getElementById('jmre-view-lineups'));

    var promptText = "You are an elite real estate video content strategist. Generate high-converting video concepts/scripts based on the following parameters:\n\n";
    promptText += "--- AGENT & BRAND PROFILE ---\n";
    promptText += "Agent / Team Name: " + agentName + "\n";
    promptText += "Market / Service Area: " + marketArea + "\n";
    promptText += "Handle / Call to Action: " + handleCta + "\n";
    promptText += "Tone / Delivery Style: " + tone + "\n";
    promptText += "Personal Style Notes: " + customStyleNotes + "\n\n";

    promptText += "--- PRODUCTION SCOPE ---\n";
    promptText += "Total Videos: " + selectedVideos + "\n";
    promptText += "Selected Style Categories: " + selectedStyleNames.join(', ') + "\n\n";

    promptText += "--- STYLE CUSTOMIZATION DETAILS ---\n";
    for (var styleKey in collectedCustomizations) {
      promptText += "[" + styleKey + "]\n";
      collectedCustomizations[styleKey].forEach(function(item) {
        promptText += "- " + item.question + "\n  Answer: " + item.answer + "\n";
      });
      promptText += "\n";
    }

    promptText += "--- INSTRUCTIONS ---\n";
    promptText += "For each planned video, start with a top-level header exactly formatted like '## Video Concept #1: [Title]'.\n";
    promptText += "Deliver the structure exactly like this for each concept:\n";
    promptText += "### #1. Catchy Video Title & Hook\n";
    promptText += "### #2. Visual Storyboard Concept / B-Roll Ideas\n";
    promptText += "### #3. Detailed Script / Outline\n";
    promptText += "Format the output cleanly. Do not use '##' for anything other than the main Video Concept titles.";

    const fetchOptions = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
            prompt: promptText
        })
    };

    try {
        const response = await fetch(`${API_BASE_URL}/api/generate`, fetchOptions);

        if (response.status === 429) {
            const errData = await response.json().catch(function () { return {}; });
            throw new Error(errData.error || "You have reached the maximum limit of 3 generations per 15 minutes.");
        }

        if (!response.ok) {
            const errData = await response.json().catch(function () { return {}; });
            throw new Error(errData.error || ('Server error: ' + response.status));
        }

        const data = await response.json();

        if (data.text && resultsContainer) {

            incrementGenerationCount();

            rawGeneratedText = data.text;

            var rawText = data.text;
            rawText = rawText.replace(/##\s*Video Concept\s*#?\s*(\d+)/gi, '## Video Concept #$1');

            var segments = rawText.split(/(?=##\s*Video Concept)/i);
            var htmlCards = '';

            segments.forEach(function(segment) {
              if (segment.trim().length > 0) {
                if (!segment.match(/^##\s*Video Concept/i)) {
                    var formattedIntro = segment
                      .replace(/#+/g, '')
                      .replace(/\*\*(.*?)\*\*/g, '<strong style="color:#ffc982;">$1</strong>')
                      .trim()
                      .replace(/\r\n|\n/g, '<br>');

                    htmlCards += '<div style="color:#ffffff; font-size:18px; font-weight:bold; margin-bottom:20px;">' + formattedIntro + '</div>';

                } else {
                    var formattedConcept = segment
                      .replace(/^##\s*(.*?)(?:\n|$)/g, '<h2 style="color:#ffffff; margin-top:0; margin-bottom:12px; font-size:18px; padding-bottom: 0;">$1</h2>')
                      .replace(/###\s*(.*?)(?:\n|$)/g, '<h3 style="color:#ffc982; margin-top:16px; margin-bottom:8px; font-size:15px;">$1</h3>')
                      .replace(/##\s*(#?\d+\..*?)(?:\n|$)/g, '<h3 style="color:#ffc982; margin-top:16px; margin-bottom:8px; font-size:15px;">$1</h3>')
                      .replace(/\*\*(.*?)\*\*/g, '<strong style="color:#ffc982;">$1</strong>')
                      .replace(/\r\n|\n/g, '<br>');

                    htmlCards += '<div class="jmre-concept-card">' + formattedConcept + '</div>';
                }
              }
            });

            lastGeneratedHtml = htmlCards;
            resultsContainer.innerHTML = '<div class="jmre-results-container">' + htmlCards + '</div>';
        } else if (resultsContainer) {
            resultsContainer.innerHTML = '<div style="color:#ff6b6b; padding:20px;">Unable to generate response. Please check parameters and try again.</div>';
        }
    } catch (err) {
        console.error("Generation request failed:", err);
        if (resultsContainer) {
          resultsContainer.innerHTML = '<div style="color:#ff6b6b; padding:20px;">Error generating scripts: ' + err.message + '</div>';
        }
    } finally {
        var actionGroup = document.getElementById('jmre-action-group');
        if (actionGroup) {
          actionGroup.classList.remove('jmre-hidden');
        }
    }
  }

})();