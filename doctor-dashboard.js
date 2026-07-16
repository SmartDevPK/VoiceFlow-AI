(function () {
  "use strict";

  // ----- STATE & STORAGE -----
  const STORAGE_KEY = 'bright-smile-doctor-state-v1';
  const defaultState = {
    conversations: [
      { id: 1, role: 'assistant', text: 'Hello Dr. Williams! I can help with patient records, diagnoses, treatment plans, and prescription recommendations.' }
    ],
    appointments: [
      {
        id: 1, patient: 'Michael Johnson', service: 'Dental Cleaning', time: '10:30 AM', room: 'Room 3',
        status: 'Checked In'
      },
      {
        id: 2, patient: 'Sarah Lee', service: 'Tooth Filling', time: '11:15 AM', room: 'Room 2',
        status: 'Waiting'
      },
      {
        id: 3, patient: 'James Brown', service: 'Consultation', time: '12:00 PM', room: 'Room 1',
        status: 'Waiting'
      },
      {
        id: 4, patient: 'Emma Wilson', service: 'Whitening', time: '1:30 PM', room: 'Room 3',
        status: 'Scheduled'
      }
    ],
    patients: [
      { id: 1, name: 'Michael Johnson', age: 45, condition: 'Gingivitis', status: 'Checked In' },
      { id: 2, name: 'Sarah Lee', age: 32, condition: 'Cavity', status: 'Waiting' },
      { id: 3, name: 'James Brown', age: 58, condition: 'Toothache', status: 'Waiting' },
      { id: 4, name: 'Emma Wilson', age: 28, condition: 'Staining', status: 'Scheduled' },
      { id: 5, name: 'Robert Taylor', age: 51, condition: 'Gum Disease', status: 'Scheduled' }
    ],
    messages: [
      { id: 1, from: 'Receptionist', text: 'Patient M. Johnson has arrived.', time: '10:25 AM' },
      { id: 2, from: 'Lab', text: 'X-ray results ready for S. Lee.', time: '10:00 AM' },
      { id: 3, from: 'Pharmacy', text: 'Prescription for J. Brown is ready.', time: '9:30 AM' },
      { id: 4, from: 'Nurse', text: 'Room 3 is prepared for next patient.', time: '9:15 AM' }
    ],
    notifications: [
      {
        id: 1, title: 'Urgent: Lab Results', text: 'Abnormal results for patient E. Wilson.', time: '10:30 AM',
        urgent: true
      },
      {
        id: 2, title: 'Patient Check-in', text: 'M. Johnson checked in for cleaning.', time: '10:15 AM',
        urgent: false
      },
      {
        id: 3, title: 'Prescription Refill', text: 'S. Lee requested a refill.', time: '9:45 AM',
        urgent: false
      },
      {
        id: 4, title: 'Equipment Alert', text: 'X-ray machine needs maintenance.', time: '9:00 AM',
        urgent: true
      }
    ],
    prescriptions: [
      { id: 1, patient: 'S. Lee', medication: 'Amoxicillin 500mg', dosage: '3× daily', status: 'Ready' },
      { id: 2, patient: 'J. Brown', medication: 'Ibuprofen 400mg', dosage: 'As needed', status: 'Sent' },
      { id: 3, patient: 'M. Johnson', medication: 'Chlorhexidine', dosage: '2× daily', status: 'Dispensed' }
    ],
    balance: 1240,
    lastCall: 'Ready',
    patientIdCounter: 6,
    prescriptionIdCounter: 4,
    history: [
      { time: '10:15 AM', action: 'Completed cleaning - M. Johnson', icon: '✅' },
      { time: '9:45 AM', action: 'Prescription issued - S. Lee', icon: '💊' },
      { time: '9:00 AM', action: 'New patient registered', icon: '👤' }
    ]
  };

  let state = loadState();

  function loadState() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (stored) return stored;
    } catch (_) { }
    return JSON.parse(JSON.stringify(defaultState));
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // ----- DOM REFS -----
  const chatMessages = document.getElementById('chatMessages');
  const assistantBubble = document.getElementById('assistantBubble');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const appointmentList = document.getElementById('appointmentList');
  const patientList = document.getElementById('patientList');
  const messageList = document.getElementById('messageList');
  const notificationList = document.getElementById('notificationList');
  const prescriptionList = document.getElementById('prescriptionList');
  const historyList = document.getElementById('historyList');
  const balanceAmount = document.getElementById('balanceAmount');
  const toast = document.getElementById('toast');
  const voiceToggle = document.getElementById('voiceToggle');
  const voiceStatus = document.getElementById('voiceStatus');
  const voiceSummary = document.getElementById('voiceSummary');
  const voiceLastCall = document.getElementById('voiceLastCall');
  let toastTimer = null;
  let recognition = null;
  let isListening = false;

  // ----- HELPERS -----
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  function closeModal(id) {
    document.getElementById(id).classList.remove('active');
  }

  function openModal(id) {
    document.getElementById(id).classList.add('active');
  }

  // ----- RENDER FUNCTIONS -----
  function renderChat() {
    if (!chatMessages) return;
    chatMessages.innerHTML = '';
    state.conversations.forEach(entry => {
      const div = document.createElement('div');
      div.className = `bubble ${entry.role === 'user' ? 'user' : 'assistant'}`;
      div.textContent = entry.text;
      chatMessages.appendChild(div);
    });
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function renderAppointments() {
    if (!appointmentList) return;
    appointmentList.innerHTML = '';
    state.appointments.forEach(a => {
      const div = document.createElement('div');
      div.className = 'upcoming-item';
      const statusColor = a.status === 'Checked In' ? '#2b8b55' : a.status === 'Waiting' ? '#a56a00' :
        '#4f617e';
      div.innerHTML = `
                <div><strong>${a.patient}</strong><p>${a.service} • ${a.room}</p></div>
                <span>${a.time}<br><small style="color:${statusColor};">${a.status}</small></span>
              `;
      appointmentList.appendChild(div);
    });
    document.getElementById('appointmentCount').textContent = `${state.appointments.length} total`;
  }

  function renderPatients() {
    if (!patientList) return;
    patientList.innerHTML = '';
    state.patients.forEach(p => {
      const div = document.createElement('div');
      div.className = 'patient-item';
      const statusClass = p.status === 'Checked In' ? 'checked-in' : p.status === 'Waiting' ? 'waiting' :
        'completed';
      div.innerHTML = `
                <div><strong>${p.name}</strong><p>${p.condition} • ${p.age} yrs</p></div>
                <span class="status-badge ${statusClass}">${p.status}</span>
              `;
      patientList.appendChild(div);
    });
    document.getElementById('patientCount').textContent = `${state.patients.length} active`;
    document.getElementById('todayPatientsCount').textContent = state.patients.length;
    const remaining = state.patients.filter(p => p.status !== 'Checked In' && p.status !== 'Completed').length;
    document.getElementById('remainingPatients').textContent = `${remaining} remaining`;
    document.getElementById('totalPatients').textContent = state.patients.length;
    const completed = state.patients.filter(p => p.status === 'Checked In').length;
    document.getElementById('completedPatients').textContent = completed;
    document.getElementById('pendingPatients').textContent = state.patients.length - completed;
    document.getElementById('todaySummary').textContent = `You have ${state.patients.length} patients scheduled for today.`;
  }

  function renderMessages() {
    if (!messageList) return;
    messageList.innerHTML = '';
    state.messages.forEach(m => {
      const div = document.createElement('div');
      div.className = 'message-item';
      div.innerHTML = `<div><strong>${m.from}</strong><p>${m.text}</p></div><span>${m.time}</span>`;
      messageList.appendChild(div);
    });
    document.getElementById('messageCount').textContent = `${state.messages.length} new`;
  }

  function renderNotifications() {
    if (!notificationList) return;
    notificationList.innerHTML = '';
    const urgent = state.notifications.filter(n => n.urgent).length;
    state.notifications.forEach(n => {
      const div = document.createElement('div');
      div.className = 'notification-item';
      div.innerHTML = `
                <div><strong>${n.urgent ? '🔴 ' : '📌 '}${n.title}</strong><p>${n.text}</p></div>
                <span>${n.time}</span>
              `;
      notificationList.appendChild(div);
    });
    document.getElementById('urgentCount').textContent = `${urgent} urgent`;
    document.getElementById('notificationCount').textContent = state.notifications.length;
  }

  function renderPrescriptions() {
    if (!prescriptionList) return;
    prescriptionList.innerHTML = '';
    state.prescriptions.forEach(p => {
      const div = document.createElement('div');
      div.className = 'prescription-item';
      div.innerHTML = `
                <div><strong>${p.patient}</strong><p>${p.medication} • ${p.dosage}</p></div>
                <span>${p.status}</span>
              `;
      prescriptionList.appendChild(div);
    });
    document.getElementById('prescriptionCount').textContent = `${state.prescriptions.length} today`;
  }

  function renderHistory() {
    if (!historyList) return;
    historyList.innerHTML = '';
    state.history.forEach(h => {
      const div = document.createElement('div');
      div.className = 'history-item';
      div.innerHTML = `
                <div><strong>${h.time}</strong><p>${h.action}</p></div>
                <span>${h.icon}</span>
              `;
      historyList.appendChild(div);
    });
  }

  function updateSummary() {
    balanceAmount.textContent = `$${state.balance}`;
    voiceLastCall.textContent = state.lastCall || 'Ready';
    const nextPatient = state.appointments.find(a => a.status === 'Checked In' || a.status === 'Waiting');
    if (nextPatient) {
      document.getElementById('nextPatientName').textContent = `${nextPatient.patient} — ${nextPatient.service}`;
      document.getElementById('nextPatientDetails').textContent =
        `${nextPatient.time} • ${nextPatient.room} • Status: ${nextPatient.status}`;
    }
    renderPatients();
    renderAppointments();
    renderPrescriptions();
    renderHistory();
  }

  function addConversation(role, text) {
    state.conversations.push({ id: Date.now(), role, text });
    saveState();
    renderChat();
  }

  function addHistory(time, action, icon) {
    state.history.unshift({ time, action, icon });
    state.history = state.history.slice(0, 10);
    saveState();
    renderHistory();
  }

  // ----- AI RESPONSE ENGINE (Medical-focused) -----
  function getAiResponse(userInput) {
    const text = userInput.toLowerCase();
    if (/(symptom|diagnosis|condition|disease)/.test(text)) {
      return 'Based on your query, common dental symptoms include tooth pain, gum swelling, sensitivity, and bleeding. I recommend a thorough examination and possibly an X-ray for accurate diagnosis.';
    }
    if (/(prescription|medication|drug|medicine)/.test(text)) {
      return 'Common prescriptions include Amoxicillin (500mg, 3× daily) for infections, Ibuprofen (400mg) for pain, and Chlorhexidine mouthwash (0.12%, 2× daily) for gum health. Always consider patient allergies.';
    }
    if (/(patient|record|history|chart)/.test(text)) {
      return 'I can help you access patient records. Please specify the patient name or ID. Current patients include Michael Johnson (Gingivitis), Sarah Lee (Cavity), and James Brown (Toothache).';
    }
    if (/(appointment|schedule|book|reschedule)/.test(text)) {
      return 'Today\'s appointments: 10:30 AM - M. Johnson (Cleaning), 11:15 AM - S. Lee (Filling), 12:00 PM - J. Brown (Consultation), 1:30 PM - E. Wilson (Whitening).';
    }
    if (/(treatment|plan|procedure|surgery)/.test(text)) {
      return 'Common dental treatments: cleanings (45 min), fillings (60 min), root canals (90 min), extractions (30 min), and whitening (60 min). Always explain the procedure and aftercare to patients.';
    }
    if (/(urgent|emergency|critical)/.test(text)) {
      return '⚠️ For emergencies: Ensure patient is stable, check vitals, call emergency services if needed, and document everything. Contact the on-call specialist immediately.';
    }
    if (/(hello|hi|hey|help)/.test(text)) {
      return 'Hello Dr. Williams! I\'m here to assist with patient care, diagnoses, prescriptions, treatment planning, and clinical decision support. How can I help you today?';
    }
    return 'I can help with patient records, symptoms, prescriptions, treatments, appointments, or urgent cases. Please specify your clinical question.';
  }

  // ----- HANDLE USER INPUT -----
  function handleUserInput(userInput) {
    if (!userInput.trim()) return;
    addConversation('user', userInput);
    assistantBubble.textContent = 'Analyzing clinical data...';
    const reply = getAiResponse(userInput);
    setTimeout(() => {
      addConversation('assistant', reply);
      assistantBubble.textContent = reply;
      state.lastCall = `Query: ${userInput}`;
      saveState();
      updateSummary();
      showToast('AI assistant updated with clinical information.');
      if (window.speechSynthesis) {
        const utter = new SpeechSynthesisUtterance(reply);
        utter.lang = 'en-US';
        utter.rate = 0.9;
        speechSynthesis.cancel();
        speechSynthesis.speak(utter);
      }
    }, 400);
  }

  // ----- VOICE RECOGNITION -----
  function startVoiceRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('Voice input is not supported in this browser.');
      return;
    }
    if (!recognition) {
      recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        const transcript = Array.from(event.results).map(r => r[0].transcript).join('').trim();
        if (transcript) {
          voiceStatus.textContent = `Heard: ${transcript}`;
          voiceSummary.textContent = `Clinical query: ${transcript}`;
          handleUserInput(transcript);
        }
      };
      recognition.onerror = () => {
        voiceStatus.textContent = 'Voice capture stopped.';
        voiceToggle.textContent = '🎤 Start voice';
        isListening = false;
      };
      recognition.onend = () => {
        voiceStatus.textContent = 'Voice capture stopped.';
        voiceToggle.textContent = '🎤 Start voice';
        isListening = false;
      };
    }
    if (isListening) {
      recognition.stop();
      isListening = false;
      voiceToggle.textContent = '🎤 Start voice';
      voiceStatus.textContent = 'Voice capture stopped.';
      return;
    }
    recognition.start();
    isListening = true;
    voiceToggle.textContent = '🛑 Stop voice';
    voiceStatus.textContent = 'Listening for clinical query...';
  }

  // ----- MODAL FUNCTIONS -----
  window.openRegisterPatient = function () {
    openModal('registerPatientModal');
  };

  window.openAIAssistant = function () {
    openModal('aiAssistantModal');
    document.getElementById('aiModalMessages').innerHTML =
      '<div style="padding: 8px 12px; background: #e6f0ff; border-radius: 12px; margin-bottom: 8px;">Hello Dr. Williams! How can I assist you with clinical decisions today?</div>';
  };

  window.openPrescriptionWriter = function () {
    openModal('prescriptionModal');
    document.getElementById('prescriptionForm').reset();
  };

  window.openReports = function () {
    // Update report data
    const completed = state.patients.filter(p => p.status === 'Checked In').length;
    const pending = state.patients.filter(p => p.status !== 'Checked In' && p.status !== 'Completed').length;
    document.getElementById('reportTotalPatients').textContent = state.patients.length;
    document.getElementById('reportCompleted').textContent = completed;
    document.getElementById('reportPending').textContent = pending;
    document.getElementById('reportNewRegistrations').textContent = state.patients.length - 5 + 2;
    document.getElementById('reportRevenue').textContent = `$${state.balance}`;
    document.getElementById('reportAvg').textContent = `$${Math.round(state.balance / state.patients.length || 0)}`;
    document.getElementById('reportPrescriptions').textContent = state.prescriptions.length;

    const reportPrescriptionList = document.getElementById('reportPrescriptionList');
    reportPrescriptionList.innerHTML = '';
    state.prescriptions.forEach(p => {
      const div = document.createElement('div');
      div.className = 'report-stat';
      div.innerHTML = `<span>${p.patient} - ${p.medication}</span><span>${p.status}</span>`;
      reportPrescriptionList.appendChild(div);
    });
    openModal('reportsModal');
  };

  window.viewPatientChart = function () {
    showToast('Opening patient chart for Michael Johnson...');
    addHistory(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      'Viewed patient chart - M. Johnson', '📋');
  };

  window.askAIModal = function () {
    const input = document.getElementById('aiModalInput');
    const msg = input.value.trim();
    if (!msg) { showToast('Please enter a clinical question.'); return; }

    const container = document.getElementById('aiModalMessages');
    const userDiv = document.createElement('div');
    userDiv.style.cssText =
      'padding: 8px 12px; background: var(--primary); color: white; border-radius: 12px; margin-bottom: 8px; text-align: right;';
    userDiv.textContent = msg;
    container.appendChild(userDiv);

    const reply = getAiResponse(msg);
    const aiDiv = document.createElement('div');
    aiDiv.style.cssText =
      'padding: 8px 12px; background: #f7faff; border: 1px solid var(--border); border-radius: 12px; margin-bottom: 8px;';
    aiDiv.textContent = reply;
    container.appendChild(aiDiv);

    container.scrollTop = container.scrollHeight;
    input.value = '';
    showToast('AI assistant responded to your clinical query.');
  };

  // ----- EVENT BINDING -----
  // Register Patient Form
  document.getElementById('registerPatientForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const name = document.getElementById('patientName').value.trim();
    const age = parseInt(document.getElementById('patientAge').value);
    const condition = document.getElementById('patientCondition').value.trim();
    const status = document.getElementById('patientStatus').value;

    if (!name || !age || !condition) {
      showToast('Please fill in all required fields.');
      return;
    }

    const newPatient = {
      id: state.patientIdCounter++,
      name,
      age,
      condition,
      status
    };

    state.patients.push(newPatient);
    state.appointments.push({
      id: Date.now(),
      patient: name,
      service: 'Consultation',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      room: 'Room ' + (state.appointments.length + 1),
      status: status === 'Checked In' ? 'Checked In' : 'Scheduled'
    });
    state.balance += 150;
    saveState();
    updateSummary();
    renderMessages();
    renderNotifications();
    showToast(`✅ Patient ${name} registered successfully!`);

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    addHistory(now, `New patient registered - ${name}`, '👤');

    closeModal('registerPatientModal');
    this.reset();
  });

  // Prescription Form
  document.getElementById('prescriptionForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const patient = document.getElementById('prescriptionPatient').value.trim();
    const medication = document.getElementById('prescriptionMedication').value.trim();
    const dosage = document.getElementById('prescriptionDosage').value.trim();
    const instructions = document.getElementById('prescriptionInstructions').value.trim();

    if (!patient || !medication || !dosage) {
      showToast('Please fill in all required fields.');
      return;
    }

    const newPrescription = {
      id: state.prescriptionIdCounter++,
      patient,
      medication,
      dosage,
      status: 'Sent'
    };

    state.prescriptions.push(newPrescription);
    saveState();
    renderPrescriptions();

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    addHistory(now, `Prescription issued - ${patient} (${medication})`, '💊');

    showToast(`💊 Prescription sent for ${patient}`);
    closeModal('prescriptionModal');
    this.reset();
  });

  // Chat form
  chatForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = chatInput.value.trim();
    if (!val) { showToast('Please enter a clinical question.'); return; }
    handleUserInput(val);
    chatInput.value = '';
  });

  // Voice toggle
  voiceToggle?.addEventListener('click', startVoiceRecognition);

  // Notification bell
  document.getElementById('notificationButton')?.addEventListener('click', () => {
    showToast(`You have ${state.notifications.length} new notifications.`);
  });

  // Pay now
  document.getElementById('payNowBtn')?.addEventListener('click', () => {
    showToast(`Today's collections total: $${state.balance} from ${state.patients.length} patients.`);
  });

  // Sidebar navigation
  document.querySelectorAll('.sidebar nav a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('href');
      const target = document.querySelector(targetId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.pushState(null, '', targetId);
      }
      document.querySelectorAll('.sidebar nav a').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      showToast(`${link.textContent.trim()} section loaded.`);
    });
  });

  // Section observer for sidebar
  function setupSectionObserver() {
    const navLinks = Array.from(document.querySelectorAll('.sidebar nav a'));
    const idToLink = new Map(navLinks.map(a => [a.getAttribute('href'), a]));
    const sections = Array.from(document.querySelectorAll('main [id]'));
    if (!sections.length) return;
    const observer = new IntersectionObserver((entries) => {
      let visible = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a
        .intersectionRatio)[0];
      if (!visible) return;
      const id = `#${visible.target.id}`;
      document.querySelectorAll('.sidebar nav a').forEach(item => item.classList.remove('active'));
      const link = idToLink.get(id);
      if (link) link.classList.add('active');
      if (history.replaceState) history.replaceState(null, '', id);
    }, { root: null, rootMargin: '-30% 0px -50% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] });
    sections.forEach(sec => observer.observe(sec));
  }

  // Close modals on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', function (e) {
      if (e.target === this) {
        this.classList.remove('active');
      }
    });
  });

  // Enter key for AI modal
  document.getElementById('aiModalInput')?.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
      window.askAIModal();
    }
  });

  // ----- INIT -----
  function init() {
    renderChat();
    renderAppointments();
    renderPatients();
    renderMessages();
    renderNotifications();
    renderPrescriptions();
    renderHistory();
    updateSummary();
    if (assistantBubble) assistantBubble.textContent =
      'Hello Dr. Williams 👋 I can help you with patient records, diagnoses, treatment plans, or prescription recommendations.';

    try {
      setupSectionObserver();
      if (location.hash) {
        const target = document.querySelector(location.hash);
        if (target) target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    } catch (e) { }
  }
  init();

  // Make functions global for onclick handlers
  window.showToast = showToast;
  window.closeModal = closeModal;
  window.openModal = openModal;
  window.askAIModal = window.askAIModal;

})();