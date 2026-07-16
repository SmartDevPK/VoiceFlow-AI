(function () {
  "use strict";

  // ----- STATE & STORAGE -----
  const STORAGE_KEY = 'bright-smile-ai-state-v1';
  const API_BASE = 'http://localhost:3000/api';
  const defaultState = {
    conversations: [
      { id: 1, role: 'assistant', text: 'Hello Emmanuel! I can help with booking, pricing, clinic hours, records, and follow-up questions.' }
    ],
    appointments: [{
      id: 1,
      service: 'Dental Cleaning',
      dentist: 'Dr. Sarah Williams',
      date: '2026-08-05',
      time: '10:30',
      notes: 'Routine cleaning',
      status: 'Confirmed'
    }],
    messages: [
      { id: 1, title: 'AI Receptionist', text: 'Your appointment is confirmed for August 5.', time: 'Just now' },
      { id: 2, title: 'Dr. Sarah', text: 'Your treatment plan is ready to review.', time: '2h ago' }
    ],
    notifications: [
      { id: 1, title: 'Appointment reminder', text: 'Cleaning on Aug 5 at 10:30 AM', time: 'Today' },
      { id: 2, title: 'Medical documents', text: 'New prescription uploaded', time: '1h ago' }
    ],
    balance: 120,
    lastCall: 'Ready'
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
    if (window.fetch && navigator.onLine) {
      pushStateToServer().catch(() => { });
    }
  }

  async function pushStateToServer() {
    try {
      await fetch(`${API_BASE}/state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state })
      });
    } catch (err) { }
  }

  async function fetchServerState() {
    try {
      const res = await fetch(`${API_BASE}/state`);
      if (!res.ok) return null;
      const json = await res.json();
      return json.state || null;
    } catch (err) { return null; }
  }

  // ----- DOM REFS -----
  const chatMessages = document.getElementById('chatMessages');
  const assistantBubble = document.getElementById('assistantBubble');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const appointmentList = document.getElementById('appointmentList');
  const contactForm = document.getElementById('contactForm');
  const contactMessage = document.getElementById('contactMessage');
  const contactPanel = document.getElementById('contact-panel');
  const contactClose = document.getElementById('contactClose');
  const messageList = document.getElementById('messageList');
  const notificationList = document.getElementById('notificationList');
  const balanceAmount = document.getElementById('balanceAmount');
  const toast = document.getElementById('toast');
  const voiceToggle = document.getElementById('voiceToggle');
  const voiceStatus = document.getElementById('voiceStatus');
  const voiceSummary = document.getElementById('voiceSummary');
  const voiceLastCall = document.getElementById('voiceLastCall');
  const lastCallLabel = document.getElementById('lastCallLabel');
  const savedChatsLabel = document.getElementById('savedChatsLabel');
  const appointmentHeadline = document.getElementById('appointmentHeadline');
  const appointmentMeta = document.getElementById('appointmentMeta');
  const assistantStatus = document.getElementById('assistantStatus');
  const assistantStatusHero = document.getElementById('assistantStatusHero');
  const adminToggle = document.getElementById('adminToggle');
  const adminPanel = document.getElementById('admin');
  const adminLogout = document.getElementById('adminLogout');
  const adminAppointmentList = document.getElementById('adminAppointmentList');
  let toastTimer = null;
  let recognition = null;
  let isListening = false;
  let adminToken = localStorage.getItem('adminToken');

  // ----- HELPERS -----
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  function formatDate(value) {
    if (!value) return 'Soon';
    const d = new Date(value);
    if (isNaN(d.getTime())) return value;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatTime(value) {
    if (!value) return 'TBD';
    const [h, m] = value.split(':');
    const d = new Date();
    d.setHours(Number(h), Number(m), 0, 0);
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  // ----- RENDER FUNCTIONS -----
  function updateSummary() {
    savedChatsLabel.textContent = state.conversations.length;
    lastCallLabel.textContent = state.lastCall || 'Ready';
    voiceLastCall.textContent = state.lastCall || 'Ready';
    if (state.appointments.length) {
      const next = state.appointments[0];
      appointmentHeadline.textContent = `${next.service} with ${next.dentist}`;
      appointmentMeta.textContent =
        `${formatDate(next.date)} • ${formatTime(next.time)} • Status: ${next.status}`;
    }
    balanceAmount.textContent = `$${state.balance}`;
    const statusText = 'Online';
    assistantStatus.textContent = statusText;
    if (assistantStatusHero) assistantStatusHero.textContent = statusText;
  }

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
      div.innerHTML =
        `<div><strong>${a.service}</strong><p>${a.dentist}</p></div><span>${formatDate(a.date)} • ${formatTime(a.time)}<br><small>${a.status}</small></span>`;
      appointmentList.appendChild(div);
    });
  }

  function renderMessages() {
    if (!messageList) return;
    messageList.innerHTML = '';
    state.messages.forEach(m => {
      const div = document.createElement('div');
      div.className = 'message-item';
      div.innerHTML = `<div><strong>${m.title}</strong><p>${m.text}</p></div><span>${m.time}</span>`;
      messageList.appendChild(div);
    });
  }

  function renderNotifications() {
    if (!notificationList) return;
    notificationList.innerHTML = '';
    state.notifications.forEach(n => {
      const div = document.createElement('div');
      div.className = 'notification-item';
      div.innerHTML = `<div><strong>${n.title}</strong><p>${n.text}</p></div><span>${n.time}</span>`;
      notificationList.appendChild(div);
    });
  }

  function pushMessage(title, text, time = 'Now') {
    state.messages.unshift({ id: Date.now(), title, text, time });
    state.messages = state.messages.slice(0, 10);
    saveState();
    renderMessages();
  }

  function pushNotification(title, text, time = 'Now') {
    state.notifications.unshift({ id: Date.now(), title, text, time });
    state.notifications = state.notifications.slice(0, 6);
    saveState();
    renderNotifications();
  }

  function addConversation(role, text) {
    state.conversations.push({ id: Date.now(), role, text });
    saveState();
    renderChat();
  }

  // ----- AI RESPONSE ENGINE -----
  function getAiResponse(userInput) {
    const text = userInput.toLowerCase();
    if (/(book|schedule|appointment|resched|reschedule|visit)/.test(text)) {
      const dateMatch = userInput.match(/\d{4}-\d{2}-\d{2}/);
      const timeMatch = userInput.match(/\b\d{1,2}:\d{2}\b/);
      const next = new Date();
      next.setDate(next.getDate() + 3);
      const dateValue = dateMatch ? dateMatch[0] : next.toISOString().slice(0, 10);
      const timeValue = timeMatch ? timeMatch[0] : '10:30';
      const service = text.includes('filling') ? 'Tooth Filling' : 'Dental Cleaning';
      const dentist = text.includes('ada') ? 'Dr. Ada Brooks' : 'Dr. Sarah Williams';
      const appt = {
        id: Date.now(),
        service,
        dentist,
        date: dateValue,
        time: timeValue,
        notes: userInput,
        status: 'Pending Approval'
      };
      state.appointments.unshift(appt);
      state.appointments = state.appointments.slice(0, 6);
      saveState();
      renderAppointments();
      pushMessage('AI Receptionist', `Your booking request for ${service} is pending approval.`, 'Just now');
      pushNotification('Appointment request', `Request pending for ${service}`, 'Now');
      return `Thanks — I've forwarded your booking request to our team. We'll confirm your appointment shortly.`;
    }
    if (/(price|cost|pay|bill|invoice|balance)/.test(text)) {
      return 'Our dental cleaning visit is $120. We can also help you review your balance and payment options.';
    }
    if (/(hour|open|hours|clinic|contact|human|agent)/.test(text)) {
      return 'Our clinic is open Monday to Friday from 8:00 AM to 6:00 PM. I can also connect you with a human agent.';
    }
    if (/(record|result|xray|x-ray|prescription|treatment|report)/.test(text)) {
      return 'Your latest records include a dental X-ray, treatment plan, and prescription, all available from your dashboard.';
    }
    if (/(cancel|remove|stop)/.test(text)) {
      if (state.appointments.length) {
        state.appointments[0].status = 'Cancelled';
        saveState();
        renderAppointments();
        pushMessage('AI Receptionist', 'Your latest appointment request has been cancelled.', 'Now');
      }
      return 'I’ve cancelled the latest appointment request for you.';
    }
    if (/(hello|hi|hey|help)/.test(text)) {
      return 'Hello! I can help you book appointments, answer questions about pricing, clinic hours, records, and follow-up care.';
    }
    return 'I can help you book an appointment, answer clinic questions, or guide you to the right care team.';
  }

  // ----- HANDLE USER INPUT (chat & voice) -----
  function handleUserInput(userInput) {
    if (!userInput.trim()) return;
    addConversation('user', userInput);
    assistantBubble.textContent = 'Thinking...';
    const reply = getAiResponse(userInput);
    setTimeout(() => {
      addConversation('assistant', reply);
      assistantBubble.textContent = reply;
      state.lastCall = `Asked: ${userInput}`;
      saveState();
      updateSummary();
      renderMessages();
      showToast('AI receptionist updated your request.');
      if (window.speechSynthesis) {
        const utter = new SpeechSynthesisUtterance(reply);
        utter.lang = 'en-US';
        utter.rate = 1;
        speechSynthesis.cancel();
        speechSynthesis.speak(utter);
      }
    }, 300);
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
          voiceSummary.textContent = `Captured request: ${transcript}`;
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
    voiceStatus.textContent = 'Listening…';
  }

  // ----- ADMIN FUNCTIONS -----
  async function fetchAdminAppointments() {
    try {
      const res = await fetch(`${API_BASE}/appointments`, { headers: { 'Authorization': `Bearer ${adminToken}` } });
      if (!res.ok) throw new Error('failed');
      return res.json();
    } catch (e) {
      return { appointments: [] };
    }
  }

  function renderAdminAppointments(list) {
    adminAppointmentList.innerHTML = '';
    const pending = list.filter(a => a.status === 'Pending Approval');
    if (!pending.length) { adminAppointmentList.innerHTML = '<p>No pending appointments.</p>'; return; }
    pending.forEach(a => {
      const card = document.createElement('div');
      card.className = 'admin-appointment-item';
      card.innerHTML = `
                  <div><strong>${a.service}</strong> — ${a.dentist} (${a.date} ${a.time})</div>
                  <div style="margin: 8px 0;">
                    <button data-id="${a.id}" data-action="approve" class="approve-btn">Approve</button>
                    <button data-id="${a.id}" data-action="reject" class="reject-btn">Reject</button>
                  </div>
                `;
      adminAppointmentList.appendChild(card);
    });
    adminAppointmentList.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.id);
        const action = btn.dataset.action;
        try {
          const res = await fetch(`${API_BASE}/appointments/${id}/${action}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ patientEmail: 'emmanuel@email.com' })
          });
          if (!res.ok) throw new Error('failed');
          showToast(`Appointment ${action === 'approve' ? 'approved' : 'rejected'}.`);
          const appt = state.appointments.find(a => a.id === id);
          if (appt) {
            appt.status = action === 'approve' ? 'Confirmed' : 'Rejected';
            saveState();
            renderAppointments();
          }
          loadAdminAppointments();
        } catch (e) {
          showToast('Action failed');
        }
      });
    });
  }

  async function loadAdminAppointments() {
    const json = await fetchAdminAppointments();
    renderAdminAppointments(json.appointments || []);
  }

  // ----- PDF GENERATION -----
  function generateXRayPDF() {
    const element = document.createElement('div');
    element.innerHTML = `
                <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
                  <h1>Dental X-Ray Report</h1>
                  <hr><p><strong>Patient:</strong> Emmanuel Michael</p><p><strong>Date:</strong> July 10, 2026</p>
                  <p><strong>Dentist:</strong> Dr. Sarah Williams</p><hr>
                  <h2>X-Ray Analysis</h2>
                  <p><strong>Type:</strong> Panoramic Dental X-Ray</p>
                  <p><strong>Findings:</strong></p>
                  <ul><li>No cavities detected in visible areas</li><li>Healthy gum line observed</li><li>All wisdom teeth fully erupted</li><li>Bone structure appears normal</li></ul>
                  <p><strong>Recommendations:</strong></p>
                  <ul><li>Continue regular brushing and flossing</li><li>Schedule cleaning every 6 months</li><li>Follow-up appointment recommended in 12 months</li></ul>
                  <hr><p style="text-align: right;"><strong>Dr. Sarah Williams, DDS</strong><br>Bright Smile Clinic</p>
                </div>
              `;
    downloadPDF(element, 'Dental_XRay_Report.pdf');
  }

  function generateTreatmentPlanPDF() {
    const element = document.createElement('div');
    element.innerHTML = `
                <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
                  <h1>Treatment Plan</h1>
                  <hr><p><strong>Patient:</strong> Emmanuel Michael</p><p><strong>Date Prepared:</strong> July 12, 2026</p>
                  <p><strong>Dentist:</strong> Dr. Sarah Williams</p><hr>
                  <h2>Recommended Treatment</h2>
                  <p><strong>Primary Procedure:</strong> Dental Cleaning</p><p><strong>Estimated Duration:</strong> 45 minutes</p>
                  <p><strong>Estimated Cost:</strong> $250</p><hr>
                  <h2>Treatment Details</h2>
                  <ol><li><strong>Professional Cleaning</strong> - Remove tartar and plaque buildup</li><li><strong>Fluoride Treatment</strong> - Strengthen tooth enamel</li><li><strong>Oral Hygiene Education</strong> - Proper brushing techniques</li></ol>
                  <hr><h2>Post-Treatment Care</h2>
                  <ul><li>Avoid eating for 30 minutes after treatment</li><li>Use fluoride mouthwash for one week</li><li>Gentle brushing for 48 hours</li><li>Avoid hard and sticky foods</li></ul>
                  <hr><p><strong>Approval Status:</strong> Pending confirmation</p>
                  <p style="text-align: right;"><strong>Dr. Sarah Williams, DDS</strong><br>Bright Smile Clinic</p>
                </div>
              `;
    downloadPDF(element, 'Treatment_Plan.pdf');
  }

  function generatePrescriptionPDF() {
    const element = document.createElement('div');
    element.innerHTML = `
                <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
                  <h1>Doctor Prescription & Pharmacy Note</h1>
                  <hr><p><strong>Patient:</strong> Emmanuel Michael</p><p><strong>Date Issued:</strong> July 15, 2026</p>
                  <p><strong>Prescribing Dentist:</strong> Dr. Sarah Williams</p><hr>
                  <h2>Medication List for Pharmacy</h2>
                  <table style="width:100%;border-collapse:collapse;">
                    <tr style="border-bottom:1px solid #ccc;"><th style="text-align:left;padding:8px;">Drug</th><th style="text-align:left;padding:8px;">Dose</th><th style="text-align:left;padding:8px;">How to take</th><th style="text-align:left;padding:8px;">Qty to buy</th></tr>
                    <tr style="border-bottom:1px solid #ccc;"><td style="padding:8px;">Amoxicillin Capsules</td><td style="padding:8px;">500 mg</td><td style="padding:8px;">Take 1 capsule every 8 hours</td><td style="padding:8px;">21 capsules</td></tr>
                    <tr style="border-bottom:1px solid #ccc;"><td style="padding:8px;">Ibuprofen Tablets</td><td style="padding:8px;">400 mg</td><td style="padding:8px;">Take 1 tablet when pain occurs</td><td style="padding:8px;">10 tablets</td></tr>
                    <tr style="border-bottom:1px solid #ccc;"><td style="padding:8px;">Chlorhexidine Mouthwash</td><td style="padding:8px;">0.12%</td><td style="padding:8px;">Rinse twice daily after brushing</td><td style="padding:8px;">1 bottle</td></tr>
                  </table>
                  <hr><h2>Important Pharmacy Instructions</h2>
                  <ul><li>Dispense exact items listed above for the patient.</li><li>Confirm allergy history before handing out the antibiotics.</li><li>Provide the mouthwash with clear oral care instructions.</li><li>If the patient has a fever or worsening pain, advise urgent follow-up.</li></ul>
                  <hr><p><strong>Valid until:</strong> August 15, 2026</p>
                  <p style="text-align: right;"><strong>Dr. Sarah Williams, DDS</strong><br>Bright Smile Clinic</p>
                </div>
              `;
    downloadPDF(element, 'Prescription.pdf');
  }

  function downloadPDF(element, filename) {
    const opt = {
      margin: 10,
      filename: filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' }
    };
    html2pdf().set(opt).from(element).save();
    showToast(`${filename} downloaded successfully`);
  }

  function printPDF(docType) {
    let htmlContent = '';
    if (docType === 'xray') {
      htmlContent = `
                  <h1>Dental X-Ray Report</h1><hr>
                  <p><strong>Patient:</strong> Emmanuel Michael</p><p><strong>Date:</strong> July 10, 2026</p>
                  <p><strong>Dentist:</strong> Dr. Sarah Williams</p><hr>
                  <h2>X-Ray Analysis</h2><p><strong>Type:</strong> Panoramic Dental X-Ray</p>
                  <p><strong>Findings:</strong></p><ul><li>No cavities detected</li><li>Healthy gum line</li><li>All wisdom teeth erupted</li><li>Normal bone structure</li></ul>
                  <p><strong>Recommendations:</strong></p><ul><li>Regular brushing and flossing</li><li>Cleaning every 6 months</li><li>Follow-up in 12 months</li></ul>
                  <hr><p style="text-align:right;"><strong>Dr. Sarah Williams, DDS</strong><br>Bright Smile Clinic</p>
                `;
    } else if (docType === 'plan') {
      htmlContent = `
                  <h1>Treatment Plan</h1><hr>
                  <p><strong>Patient:</strong> Emmanuel Michael</p><p><strong>Date Prepared:</strong> July 12, 2026</p>
                  <p><strong>Dentist:</strong> Dr. Sarah Williams</p><hr>
                  <h2>Recommended Treatment</h2><p><strong>Primary Procedure:</strong> Dental Cleaning</p>
                  <p><strong>Estimated Duration:</strong> 45 minutes</p><p><strong>Estimated Cost:</strong> $250</p><hr>
                  <h2>Treatment Details</h2><ol><li>Professional Cleaning</li><li>Fluoride Treatment</li><li>Oral Hygiene Education</li></ol>
                  <hr><h2>Post-Treatment Care</h2><ul><li>Avoid eating for 30 minutes</li><li>Use fluoride mouthwash for one week</li><li>Gentle brushing for 48 hours</li></ul>
                  <hr><p><strong>Approval Status:</strong> Pending confirmation</p>
                  <p style="text-align:right;"><strong>Dr. Sarah Williams, DDS</strong><br>Bright Smile Clinic</p>
                `;
    } else if (docType === 'prescription') {
      htmlContent = `
                  <h1>Doctor Prescription & Pharmacy Note</h1><hr>
                  <p><strong>Patient:</strong> Emmanuel Michael</p><p><strong>Date Issued:</strong> July 15, 2026</p>
                  <p><strong>Prescribing Dentist:</strong> Dr. Sarah Williams</p><hr>
                  <h2>Medication List for Pharmacy</h2>
                  <table style="width:100%;border-collapse:collapse;"><tr style="border-bottom:1px solid #ccc;"><th style="text-align:left;padding:8px;">Drug</th><th style="text-align:left;padding:8px;">Dose</th><th style="text-align:left;padding:8px;">How to take</th><th style="text-align:left;padding:8px;">Qty to buy</th></tr>
                  <tr><td style="padding:8px;">Amoxicillin Capsules</td><td style="padding:8px;">500 mg</td><td style="padding:8px;">Take 1 capsule every 8 hours</td><td style="padding:8px;">21 capsules</td></tr>
                  <tr><td style="padding:8px;">Ibuprofen Tablets</td><td style="padding:8px;">400 mg</td><td style="padding:8px;">Take 1 tablet when pain occurs</td><td style="padding:8px;">10 tablets</td></tr>
                  <tr><td style="padding:8px;">Chlorhexidine Mouthwash</td><td style="padding:8px;">0.12%</td><td style="padding:8px;">Rinse twice daily after brushing</td><td style="padding:8px;">1 bottle</td></tr></table>
                  <hr><h2>Important Pharmacy Instructions</h2>
                  <ul><li>Dispense exact items listed above for the patient.</li><li>Confirm allergy history before handing out the antibiotics.</li><li>Provide the mouthwash with clear oral care instructions.</li><li>If the patient has a fever or worsening pain, advise urgent follow-up.</li></ul>
                  <hr><p><strong>Valid until:</strong> August 15, 2026</p>
                  <p style="text-align:right;"><strong>Dr. Sarah Williams, DDS</strong><br>Bright Smile Clinic</p>
                `;
    }
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
                <html><head><title>Print Document</title>
                <style>body{font-family:Arial,sans-serif;padding:20px;} h1{margin-bottom:10px;} hr{margin:15px 0;} table{width:100%;border-collapse:collapse;} th,td{border-bottom:1px solid #ccc;padding:8px;text-align:left;} @media print{body{padding:0;}}
                </style></head>
                <body>${htmlContent}<script>window.print();window.onafterprint=function(){window.close();};<\/script></body></html>
              `);
  }

  // ----- EVENT BINDING -----
  // Chat form
  chatForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = chatInput.value.trim();
    if (!val) { showToast('Please enter a message.'); return; }
    handleUserInput(val);
    chatInput.value = '';
  });

  // Voice toggle
  voiceToggle?.addEventListener('click', startVoiceRecognition);

  // Quick action buttons
  document.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'chat') {
        chatInput?.focus();
        assistantBubble.textContent = 'I can help you book, reschedule, or answer questions about your treatment.';
        showToast('AI receptionist is ready to help.');
      } else if (action === 'records') {
        handleUserInput('Show me my latest medical records.');
      } else if (action === 'contact') {
        contactPanel.style.display = 'block';
        contactPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        showToast('Contact form is ready.');
      }
    });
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
      showToast(`${link.textContent.trim()} selected.`);
    });
  });

  // Section observer for sidebar
  function setupSectionObserver() {
    const navLinks = Array.from(document.querySelectorAll('.sidebar nav a'));
    const idToLink = new Map(navLinks.map(a => [a.getAttribute('href'), a]));
    const sections = Array.from(document.querySelectorAll('main [id]'));
    if (!sections.length) return;
    const observer = new IntersectionObserver((entries) => {
      let visible = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const id = `#${visible.target.id}`;
      document.querySelectorAll('.sidebar nav a').forEach(item => item.classList.remove('active'));
      const link = idToLink.get(id);
      if (link) link.classList.add('active');
      if (history.replaceState) history.replaceState(null, '', id);
    }, { root: null, rootMargin: '-30% 0px -50% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] });
    sections.forEach(sec => observer.observe(sec));
  }

  // Notification bell
  document.getElementById('notificationButton')?.addEventListener('click', () => {
    pushNotification('Updates', 'You have fresh patient updates.', 'Now');
    showToast('You have new updates waiting.');
  });

  // Contact form
  contactForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(contactForm);
    const data = {
      name: fd.get('name'),
      email: fd.get('email'),
      phone: fd.get('phone'),
      subject: fd.get('subject'),
      message: fd.get('message')
    };
    try {
      const res = await fetch(`${API_BASE}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('failed');
      contactMessage.textContent = 'Your message has been sent to the clinic. We will get back to you soon.';
      contactMessage.style.color = 'green';
      showToast('Contact form sent successfully.');
      pushMessage('Clinic', `You sent a contact request: ${data.subject}`, 'Just now');
      contactForm.reset();
      setTimeout(() => {
        contactPanel.style.display = 'none';
        contactMessage.textContent = '';
        contactMessage.style.color = '';
      }, 3000);
    } catch (e) {
      contactMessage.textContent = 'Failed to send. Please try again.';
      contactMessage.style.color = 'red';
      showToast('Contact form error');
    }
  });

  // Contact close
  contactClose?.addEventListener('click', () => {
    contactPanel.style.display = 'none';
    contactMessage.textContent = '';
  });

  // Pay now
  document.getElementById('payNowBtn')?.addEventListener('click', () => {
    state.balance = 0;
    saveState();
    balanceAmount.textContent = '$0';
    pushMessage('Billing', 'Your balance has been cleared successfully.', 'Now');
    pushNotification('Payment received', 'Your outstanding balance is now paid', 'Now');
    showToast('Payment completed successfully.');
  });

  // PDF buttons
  document.querySelectorAll('[data-pdf-download]').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.docType;
      if (type === 'xray') generateXRayPDF();
      else if (type === 'plan') generateTreatmentPlanPDF();
      else if (type === 'prescription') generatePrescriptionPDF();
    });
  });
  document.querySelectorAll('[data-pdf-print]').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.docType;
      printPDF(type);
      showToast('Printing document...');
    });
  });

  // Admin toggle
  adminToggle?.addEventListener('click', async () => {
    if (adminToken) {
      adminPanel.style.display = adminPanel.style.display === 'none' ? 'block' : 'none';
      if (adminPanel.style.display === 'block') {
        adminPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        loadAdminAppointments();
      }
    } else {
      const password = prompt('Enter staff password to access admin panel:');
      if (!password) return;
      try {
        const res = await fetch(`${API_BASE}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password })
        });
        if (!res.ok) { showToast('Invalid password'); return; }
        const json = await res.json();
        adminToken = json.token;
        localStorage.setItem('adminToken', adminToken);
        adminPanel.style.display = 'block';
        adminPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        loadAdminAppointments();
        showToast('Admin panel unlocked.');
      } catch (e) {
        showToast('Login failed');
      }
    }
  });

  adminLogout?.addEventListener('click', () => {
    adminToken = null;
    localStorage.removeItem('adminToken');
    adminPanel.style.display = 'none';
    adminToggle.textContent = '👨‍💼 Staff';
    showToast('Admin panel logged out.');
  });

  // ----- INIT -----
  function init() {
    renderChat();
    renderAppointments();
    renderMessages();
    renderNotifications();
    updateSummary();
    if (assistantBubble) assistantBubble.textContent =
      'Hello Emmanuel 👋 I can help you book, reschedule, or answer questions about your treatment.';

    if (window.fetch && navigator.onLine) {
      fetchServerState().then(serverState => {
        if (serverState) {
          state = Object.assign({}, state, serverState);
          saveState();
          renderChat();
          renderAppointments();
          renderMessages();
          renderNotifications();
          updateSummary();
          showToast('Synchronized with server.');
        }
      }).catch(() => { });
    }

    try {
      setupSectionObserver();
      if (location.hash) {
        const target = document.querySelector(location.hash);
        if (target) target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    } catch (e) { }

    if (adminToken) {
      adminToggle.textContent = '👨‍💼 Staff';
      loadAdminAppointments();
      adminPanel.style.display = 'block';
    }
  }
  init();

})();