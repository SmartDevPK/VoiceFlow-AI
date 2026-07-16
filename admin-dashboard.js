(function () {
  "use strict";

  // ----- STATE & STORAGE -----
  const ADMIN_STORAGE_KEY = 'bright-smile-admin-state-v2';

  const defaultState = {
    patients: [
      {
        id: 1, name: 'Michael Johnson', age: 45, lastVisit: 'Today', status: 'Active', email: 'michael@email.com',
        phone: '+1 234 567 8901'
      },
      {
        id: 2, name: 'Sarah Lee', age: 32, lastVisit: 'Today', status: 'Active', email: 'sarah@email.com',
        phone: '+1 234 567 8902'
      },
      {
        id: 3, name: 'James Brown', age: 58, lastVisit: 'Yesterday', status: 'Active', email: 'james@email.com',
        phone: '+1 234 567 8903'
      },
      {
        id: 4, name: 'Emma Wilson', age: 28, lastVisit: '2 days ago', status: 'Active', email: 'emma@email.com',
        phone: '+1 234 567 8904'
      },
      {
        id: 5, name: 'Robert Taylor', age: 51, lastVisit: '3 days ago', status: 'Inactive',
        email: 'robert@email.com', phone: '+1 234 567 8905'
      }
    ],
    doctors: [
      { id: 1, name: 'Dr. Sarah Williams', specialty: 'Dentistry', patients: 45, status: 'Online' },
      { id: 2, name: 'Dr. Ada Brooks', specialty: 'Orthodontics', patients: 32, status: 'Online' },
      { id: 3, name: 'Dr. Michael Cole', specialty: 'Oral Surgery', patients: 28, status: 'Offline' },
      { id: 4, name: 'Dr. Lisa Park', specialty: 'Periodontics', patients: 23, status: 'Online' }
    ],
    appointments: [
      { id: 1, patient: 'Michael Johnson', doctor: 'Dr. Sarah Williams', time: '10:30 AM', status: 'Completed' },
      { id: 2, patient: 'Sarah Lee', doctor: 'Dr. Ada Brooks', time: '11:15 AM', status: 'In Progress' },
      { id: 3, patient: 'James Brown', doctor: 'Dr. Michael Cole', time: '12:00 PM', status: 'Scheduled' },
      { id: 4, patient: 'Emma Wilson', doctor: 'Dr. Sarah Williams', time: '1:30 PM', status: 'Scheduled' },
      { id: 5, patient: 'Robert Taylor', doctor: 'Dr. Lisa Park', time: '2:45 PM', status: 'Scheduled' },
      { id: 6, patient: 'Anna White', doctor: 'Dr. Ada Brooks', time: '3:30 PM', status: 'Scheduled' }
    ],
    messages: [
      {
        id: 1, from: 'Michael Johnson', subject: 'Appointment Confirmation', body: 'Hi, I want to confirm my appointment for tomorrow at 10:30 AM. Please let me know if there are any changes.', time: '10:30 AM',
        read: false
      },
      {
        id: 2, from: 'Sarah Lee', subject: 'Prescription Refill Request', body: 'Dr. Williams, I need a refill for my Amoxicillin prescription. Can you please send it to the pharmacy?', time: '9:15 AM',
        read: false
      },
      {
        id: 3, from: 'Emma Wilson', subject: 'Billing Question', body: 'I have a question about my recent bill. I was charged $250 for the cleaning but I thought it was covered by insurance.', time: 'Yesterday',
        read: false
      },
      { id: 4, from: 'James Brown', subject: 'Thank You', body: 'Thanks for the great treatment yesterday. My tooth feels much better now!', time: 'Yesterday', read: true },
      {
        id: 5, from: 'Robert Taylor', subject: 'Appointment Reschedule', body: 'I need to reschedule my appointment for next week. Is there any availability on Wednesday?', time: '2 days ago',
        read: true
      }
    ],
    activity: [
      { time: '10:32 AM', action: 'Patient M. Johnson checked in', icon: '🔄' },
      { time: '10:15 AM', action: 'Dr. Williams completed a cleaning', icon: '✅' },
      { time: '9:45 AM', action: 'Prescription issued for S. Lee', icon: '💊' },
      { time: '9:30 AM', action: 'New patient registered: James Brown', icon: '👤' },
      { time: '9:00 AM', action: 'Clinic opened for the day', icon: '🏥' }
    ],
    revenue: {
      total: 45280,
      consultations: 18500,
      procedures: 22300,
      prescriptions: 4480,
      other: 0
    },
    metrics: {
      satisfaction: 94,
      fillRate: 87,
      waitTime: 12,
      noShowRate: 8
    },
    settings: {
      clinicName: 'Bright Smile AI Dental Clinic',
      clinicAddress: '123 Healthcare Ave, Medical District',
      phone: '+1 (555) 123-4567',
      email: 'clinic@brightsmile.ai',
      weekdayHours: '8:00 AM - 6:00 PM',
      saturdayHours: '9:00 AM - 2:00 PM',
      sundayHours: 'Closed',
      consultationFee: '$150',
      cleaningFee: '$250',
      insurance: 'BlueCross, Aetna, Cigna, UnitedHealth',
      emailNotifications: true,
      smsReminders: true,
      aiAssistant: true,
      autoConfirm: false
    },
    totalPatients: 128,
    totalDoctors: 8,
    totalAppointments: 342,
    totalRevenue: 45280,
    patientIdCounter: 6,
    appointmentIdCounter: 7,
    currentEditSetting: ''
  };

  let state = loadState();

  function loadState() {
    try {
      const stored = JSON.parse(localStorage.getItem(ADMIN_STORAGE_KEY) || 'null');
      if (stored) return stored;
    } catch (_) { }
    return JSON.parse(JSON.stringify(defaultState));
  }

  function saveState() {
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(state));
  }

  // ----- DOM REFS -----
  const toast = document.getElementById('toast');
  const recentPatientsList = document.getElementById('recentPatientsList');
  const doctorsList = document.getElementById('doctorsList');
  const recentAppointmentsList = document.getElementById('recentAppointmentsList');
  const activityList = document.getElementById('activityList');
  const messagesList = document.getElementById('messagesList');
  let toastTimer = null;

  // ----- HELPERS -----
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  function openModal(id) {
    document.getElementById(id).classList.add('active');
    if (id === 'patientsModal') renderAllPatients();
    else if (id === 'doctorsModal') renderAllDoctors();
    else if (id === 'appointmentsModal') renderAllAppointments();
    else if (id === 'revenueModal') renderRevenueDetail();
  }

  function closeModal(id) {
    document.getElementById(id).classList.remove('active');
  }

  function generateReport() {
    showToast('📊 Generating comprehensive clinic report...');
    setTimeout(() => {
      const report = `
                📊 BRIGHT SMILE CLINIC - MONTHLY REPORT
                ====================================
                Total Patients: ${state.totalPatients}
                Active Doctors: ${state.totalDoctors}
                Appointments: ${state.totalAppointments}
                Revenue: $${state.totalRevenue.toLocaleString()}
                Satisfaction Rate: ${state.metrics.satisfaction}%
                No-Show Rate: ${state.metrics.noShowRate}%
                ====================================
                Generated: ${new Date().toLocaleString()}
              `;
      const blob = new Blob([report], { type: 'text/plain' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `clinic_report_${new Date().toISOString().slice(0, 10)}.txt`;
      link.click();
      showToast('✅ Report downloaded successfully!');
    }, 1500);
  }

  // ----- SETTINGS FUNCTIONS -----
  function editSetting(settingName) {
    state.currentEditSetting = settingName;
    document.getElementById('settingsEditTitle').textContent = `✏️ Edit ${settingName}`;
    const currentValue = state.settings[settingName.replace(/\s+/g, '')] || state.settings[settingName
      .toLowerCase().replace(/\s+/g, '')] || '';
    document.getElementById('settingsEditInput').value = currentValue || '';
    openModal('settingsEditModal');
  }

  function saveEditedSetting() {
    const value = document.getElementById('settingsEditInput').value.trim();
    if (!value) {
      showToast('Please enter a value.');
      return;
    }

    const settingName = state.currentEditSetting;
    const key = settingName.replace(/\s+/g, '').toLowerCase();
    // Try to find the matching key in settings
    const settingsKeys = Object.keys(state.settings);
    let foundKey = null;
    for (let k of settingsKeys) {
      if (k.toLowerCase() === key || k.toLowerCase().includes(key) || key.includes(k.toLowerCase())) {
        foundKey = k;
        break;
      }
    }

    if (foundKey) {
      state.settings[foundKey] = value;
      saveState();
      renderSettings();
      showToast(`✅ ${settingName} updated successfully!`);
      closeModal('settingsEditModal');
    } else {
      showToast('Could not find setting to update.');
    }
  }

  function toggleSwitch(element) {
    element.classList.toggle('active');
    const settingName = element.closest('.settings-row').querySelector('.label').textContent;
    const isActive = element.classList.contains('active');

    // Find the corresponding setting key
    const key = settingName.toLowerCase().replace(/\s+/g, '');
    const settingsKeys = Object.keys(state.settings);
    for (let k of settingsKeys) {
      if (k.toLowerCase() === key || k.toLowerCase().includes(key) || key.includes(k.toLowerCase())) {
        state.settings[k] = isActive;
        saveState();
        showToast(`✅ ${settingName} ${isActive ? 'enabled' : 'disabled'}`);
        break;
      }
    }
  }

  function resetSettings() {
    if (confirm('Reset all settings to default values?')) {
      const defaults = {
        clinicName: 'Bright Smile AI Dental Clinic',
        clinicAddress: '123 Healthcare Ave, Medical District',
        phone: '+1 (555) 123-4567',
        email: 'clinic@brightsmile.ai',
        weekdayHours: '8:00 AM - 6:00 PM',
        saturdayHours: '9:00 AM - 2:00 PM',
        sundayHours: 'Closed',
        consultationFee: '$150',
        cleaningFee: '$250',
        insurance: 'BlueCross, Aetna, Cigna, UnitedHealth',
        emailNotifications: true,
        smsReminders: true,
        aiAssistant: true,
        autoConfirm: false
      };
      Object.assign(state.settings, defaults);
      saveState();
      renderSettings();
      showToast('✅ Settings reset to defaults');
    }
  }

  function saveSettings() {
    showToast('✅ All settings saved successfully!');
  }

  function renderSettings() {
    // Update all setting values in the DOM
    const settings = state.settings;
    const sections = document.querySelectorAll('.settings-section');

    sections.forEach(section => {
      const rows = section.querySelectorAll('.settings-row');
      rows.forEach(row => {
        const labelEl = row.querySelector('.label');
        const descEl = row.querySelector('.description');
        const toggle = row.querySelector('.toggle-switch');

        if (labelEl && descEl) {
          const label = labelEl.textContent;
          const key = label.toLowerCase().replace(/\s+/g, '');
          // Find matching setting
          for (let k of Object.keys(settings)) {
            if (k.toLowerCase() === key || k.toLowerCase().includes(key) || key.includes(k
              .toLowerCase())) {
              const value = settings[k];
              if (typeof value === 'boolean') {
                if (toggle) {
                  if (value) {
                    toggle.classList.add('active');
                  } else {
                    toggle.classList.remove('active');
                  }
                }
              } else if (descEl) {
                descEl.textContent = value;
              }
              break;
            }
          }
        }
      });
    });
  }

  // ----- RENDER FUNCTIONS -----
  function renderPatients() {
    if (!recentPatientsList) return;
    recentPatientsList.innerHTML = '';
    state.patients.slice(0, 5).forEach(p => {
      const div = document.createElement('div');
      div.className = 'admin-list-item';
      const statusClass = p.status === 'Active' ? 'active' : 'pending';
      div.innerHTML = `
                <div class="item-info">
                  <strong>${p.name}</strong>
                  <p>${p.age} yrs • Last visit: ${p.lastVisit}</p>
                </div>
                <span class="item-status ${statusClass}">${p.status}</span>
              `;
      recentPatientsList.appendChild(div);
    });
    document.getElementById('patientCount').textContent = `${state.patients.filter(p => p.status === 'Active').length} active`;
  }

  function renderAllPatients() {
    const container = document.getElementById('allPatientsList');
    container.innerHTML = '';
    state.patients.forEach(p => {
      const div = document.createElement('div');
      div.className = 'admin-list-item';
      const statusClass = p.status === 'Active' ? 'active' : 'pending';
      div.innerHTML = `
                <div class="item-info">
                  <strong>${p.name}</strong>
                  <p>${p.age} yrs • ${p.email} • ${p.phone}</p>
                </div>
                <span class="item-status ${statusClass}">${p.status}</span>
              `;
      container.appendChild(div);
    });
  }

  function renderDoctors() {
    if (!doctorsList) return;
    doctorsList.innerHTML = '';
    state.doctors.forEach(d => {
      const div = document.createElement('div');
      div.className = 'admin-list-item';
      const statusClass = d.status === 'Online' ? 'active' : 'pending';
      div.innerHTML = `
                <div class="item-info">
                  <strong>${d.name}</strong>
                  <p>${d.specialty} • ${d.patients} patients</p>
                </div>
                <span class="item-status ${statusClass}">${d.status}</span>
              `;
      doctorsList.appendChild(div);
    });
    document.getElementById('doctorCount').textContent = state.doctors.length;
  }

  function renderAllDoctors() {
    const container = document.getElementById('allDoctorsList');
    container.innerHTML = '';
    state.doctors.forEach(d => {
      const div = document.createElement('div');
      div.className = 'admin-list-item';
      const statusClass = d.status === 'Online' ? 'active' : 'pending';
      div.innerHTML = `
                <div class="item-info">
                  <strong>${d.name}</strong>
                  <p>${d.specialty} • ${d.patients} patients</p>
                </div>
                <span class="item-status ${statusClass}">${d.status}</span>
              `;
      container.appendChild(div);
    });
  }

  function renderAppointments() {
    if (!recentAppointmentsList) return;
    recentAppointmentsList.innerHTML = '';
    state.appointments.slice(0, 6).forEach(a => {
      const div = document.createElement('div');
      div.className = 'admin-list-item';
      const statusClass = a.status === 'Completed' ? 'completed' : a.status === 'In Progress' ? 'active' :
        'pending';
      div.innerHTML = `
                <div class="item-info">
                  <strong>${a.patient}</strong>
                  <p>${a.doctor} • ${a.time}</p>
                </div>
                <span class="item-status ${statusClass}">${a.status}</span>
              `;
      recentAppointmentsList.appendChild(div);
    });
    document.getElementById('appointmentCount').textContent = `${state.appointments.length} today`;
  }

  function renderAllAppointments() {
    const container = document.getElementById('allAppointmentsList');
    container.innerHTML = '';
    state.appointments.forEach(a => {
      const div = document.createElement('div');
      div.className = 'admin-list-item';
      const statusClass = a.status === 'Completed' ? 'completed' : a.status === 'In Progress' ? 'active' :
        'pending';
      div.innerHTML = `
                <div class="item-info">
                  <strong>${a.patient}</strong>
                  <p>${a.doctor} • ${a.time}</p>
                </div>
                <span class="item-status ${statusClass}">${a.status}</span>
              `;
      container.appendChild(div);
    });
  }

  function renderMessages() {
    if (!messagesList) return;
    messagesList.innerHTML = '';
    const unread = state.messages.filter(m => !m.read).length;
    state.messages.forEach(m => {
      const div = document.createElement('div');
      div.className = `message-preview ${!m.read ? 'unread' : ''}`;
      div.innerHTML = `
                <div class="message-header">
                  <strong>${m.from}</strong>
                  <span class="time">${m.time}</span>
                </div>
                <div class="message-subject">${m.subject}</div>
                <div class="message-body">${m.body.substring(0, 100)}${m.body.length > 100 ? '...' : ''}</div>
                <div class="message-actions">
                  <button class="ghost-btn compact" onclick="viewMessage(${m.id})">View Details</button>
                  ${!m.read ? `<button class="primary-btn compact" onclick="markAsRead(${m.id})">Mark as Read</button>` : ''}
                </div>
              `;
      messagesList.appendChild(div);
    });
    document.getElementById('unreadCount').textContent = `${unread} unread`;
  }

  function viewMessage(id) {
    const message = state.messages.find(m => m.id === id);
    if (!message) return;

    if (!message.read) {
      message.read = true;
      saveState();
      renderMessages();
    }

    document.getElementById('messageDetailTitle').textContent = `✉️ Message from ${message.from}`;
    document.getElementById('messageDetailContent').innerHTML = `
              <div class="detail-row"><strong>From:</strong> ${message.from}</div>
              <div class="detail-row"><strong>Subject:</strong> ${message.subject}</div>
              <div class="detail-row"><strong>Time:</strong> ${message.time}</div>
              <div class="detail-row"><strong>Message:</strong></div>
              <div style="padding: 12px; background: #f8fbff; border-radius: 8px; margin-top: 8px;">${message.body}</div>
              <div style="margin-top: 16px;">
                <button class="ghost-btn compact" onclick="replyToMessage(${message.id})">Reply</button>
                <button class="primary-btn compact" onclick="closeModal('messageDetailModal')">Close</button>
              </div>
            `;
    openModal('messageDetailModal');
  }

  function markAsRead(id) {
    const message = state.messages.find(m => m.id === id);
    if (message) {
      message.read = true;
      saveState();
      renderMessages();
      showToast('Message marked as read.');
    }
  }

  function replyToMessage(id) {
    const message = state.messages.find(m => m.id === id);
    if (message) {
      const reply = prompt(`Reply to ${message.from}:`, `Re: ${message.subject}\n\nDear ${message.from.split(' ')[0]},`);
      if (reply && reply.trim()) {
        state.messages.push({
          id: Date.now(),
          from: 'Admin',
          subject: `Re: ${message.subject}`,
          body: reply.trim(),
          time: 'Just now',
          read: false
        });
        saveState();
        renderMessages();
        showToast('Reply sent successfully!');
        closeModal('messageDetailModal');
      }
    }
  }

  function renderActivity() {
    if (!activityList) return;
    activityList.innerHTML = '';
    state.activity.forEach(a => {
      const div = document.createElement('div');
      div.className = 'admin-list-item';
      div.innerHTML = `
                <div class="item-info">
                  <strong>${a.time}</strong>
                  <p>${a.action}</p>
                </div>
                <span>${a.icon}</span>
              `;
      activityList.appendChild(div);
    });
  }

  function renderRevenueDetail() {
    const container = document.getElementById('revenueDetail');
    container.innerHTML = `
              <div style="padding: 12px 0;">
                <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eef3f8;">
                  <span>Total Revenue</span>
                  <strong>$${state.revenue.total.toLocaleString()}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eef3f8;">
                  <span>Consultations</span>
                  <strong>$${state.revenue.consultations.toLocaleString()}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eef3f8;">
                  <span>Procedures</span>
                  <strong>$${state.revenue.procedures.toLocaleString()}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eef3f8;">
                  <span>Prescriptions</span>
                  <strong>$${state.revenue.prescriptions.toLocaleString()}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 8px 0;">
                  <span>Other Services</span>
                  <strong>$${state.revenue.other.toLocaleString()}</strong>
                </div>
                <div style="margin-top: 16px; padding: 12px; background: #f8fbff; border-radius: 8px;">
                  <strong>📊 Monthly Growth:</strong> 15% increase from last month
                </div>
              </div>
            `;
  }

  function updateStats() {
    document.getElementById('totalPatients').textContent = state.totalPatients;
    document.getElementById('totalDoctors').textContent = state.totalDoctors;
    document.getElementById('totalAppointments').textContent = state.totalAppointments;
    document.getElementById('totalRevenue').textContent = `$${state.totalRevenue.toLocaleString()}`;

    document.getElementById('revenueTotal').textContent = `$${state.revenue.total.toLocaleString()}`;
    document.getElementById('revenueConsultations').textContent = `$${state.revenue.consultations.toLocaleString()}`;
    document.getElementById('revenueProcedures').textContent = `$${state.revenue.procedures.toLocaleString()}`;
    document.getElementById('revenuePrescriptions').textContent = `$${state.revenue.prescriptions.toLocaleString()}`;
    document.getElementById('revenueOther').textContent = `$${state.revenue.other.toLocaleString()}`;

    document.getElementById('clinicRating').textContent = `${state.metrics.satisfaction}%`;
    document.querySelector('.sidebar-card .progress span').style.width = `${state.metrics.satisfaction}%`;
    document.getElementById('notificationCount').textContent = state.messages.filter(m => !m.read).length;
  }

  // ----- INIT -----
  function init() {
    renderPatients();
    renderDoctors();
    renderAppointments();
    renderMessages();
    renderActivity();
    renderSettings();
    updateStats();

    window.showToast = showToast;
    window.openModal = openModal;
    window.closeModal = closeModal;
    window.viewMessage = viewMessage;
    window.markAsRead = markAsRead;
    window.replyToMessage = replyToMessage;
    window.generateReport = generateReport;
    window.editSetting = editSetting;
    window.saveEditedSetting = saveEditedSetting;
    window.toggleSwitch = toggleSwitch;
    window.resetSettings = resetSettings;
    window.saveSettings = saveSettings;
  }

  init();

  // ----- EVENT BINDING -----
  document.getElementById('notificationButton')?.addEventListener('click', () => {
    const unread = state.messages.filter(m => !m.read).length;
    showToast(`You have ${unread} unread messages.`);
  });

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

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', function (e) {
      if (e.target === this) {
        this.classList.remove('active');
      }
    });
  });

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
  setupSectionObserver();

  setInterval(() => {
    const randomVal = Math.floor(Math.random() * 5) + 1;
    if (Math.random() > 0.7) {
      state.totalPatients += randomVal;
      saveState();
      document.getElementById('totalPatients').textContent = state.totalPatients;
    }
  }, 30000);

})();