document.addEventListener('DOMContentLoaded',()=>{
  const toggle=document.querySelector('.nav__toggle');
  const menu=document.getElementById('primary-menu');
  const yearEl=document.getElementById('year');
  
  // Authentication elements
  const accountLink = document.getElementById('accountLink');
  const loginLink = document.getElementById('loginLink');
  const logoutLink = document.getElementById('logoutLink');
  const logoutInProfileBtn = document.getElementById('logoutInProfileBtn');

  // Dev bypass: add ?bypassAuth=1 to URL to simulate a logged-in user
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('bypassAuth') === '1') {
      // Seed dummy auth data
      localStorage.setItem('userToken','dev-bypass-token');
      if (!localStorage.getItem('userEmail')) localStorage.setItem('userEmail','dev@example.com');
      if (!localStorage.getItem('userName')) localStorage.setItem('userName','Developer User');
      // Optionally remember across visits
      localStorage.setItem('rememberMe','true');
      // Clean URL (remove query param) without reloading
      const url = new URL(window.location.href);
      url.searchParams.delete('bypassAuth');
      window.history.replaceState({},'',url.toString());
    }
  } catch(_) {}

  if(yearEl){yearEl.textContent=new Date().getFullYear();}

  if(toggle&&menu){
    const setState=(open)=>{
      toggle.setAttribute('aria-expanded',String(open));
      menu.classList.toggle('is-open',open);
      toggle.setAttribute('aria-label',open? 'Close menu':'Open menu');
      document.body.style.overflow= open? 'hidden':'auto';
    };
    toggle.addEventListener('click',()=>{
      const isOpen=menu.classList.contains('is-open');
      setState(!isOpen);
    });
    menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setState(false)));
  }

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(link=>{
    link.addEventListener('click',e=>{
      const id=link.getAttribute('href');
      if(id && id.length>1){
        const target=document.querySelector(id);
        if(target){
          e.preventDefault();
          target.scrollIntoView({behavior:'smooth',block:'start'});
        }
      }
    });
  });

  // Profile: avatar upload and localStorage persistence
  const form=document.getElementById('profileForm');
  const avatarInput=document.getElementById('avatarInput');
  const avatarBtn=document.getElementById('avatarBtn');
  const avatarImg=document.getElementById('avatarImg');
  const displayName=document.getElementById('displayName');
  const displayEmail=document.getElementById('displayEmail');

  const STORAGE_KEY='spower.profile.v1';
  
  // Country -> dial code mapping (minimal set; extend as needed)
  const COUNTRY_DIAL_CODES = {
    'india': '+91',
    'united states': '+1', 'usa': '+1', 'us': '+1',
    'united kingdom': '+44', 'uk': '+44',
    'canada': '+1',
    'australia': '+61',
    'germany': '+49',
    'france': '+33',
    'italy': '+39',
    'spain': '+34',
    'china': '+86',
    'japan': '+81',
    'pakistan': '+92',
    'bangladesh': '+880',
    'nepal': '+977',
    'sri lanka': '+94',
  };

  function getDialCodeForCountry(countryName){
    if(!countryName) return '';
    const key = String(countryName).trim().toLowerCase();
    return COUNTRY_DIAL_CODES[key] || '';
  }

  // Auto-prefix phone with country dial code in profile modal
  const profileCountryInput = form ? form.elements.namedItem('Country') : null;
  const profilePhoneInput = form ? form.elements.namedItem('phone') : null;
  function maybePrefixPhoneWithDialCode(phoneEl, countryEl){
    if(!phoneEl || !countryEl) return;
    const dial = getDialCodeForCountry(countryEl.value);
    if(!dial) return;
    const val = phoneEl.value.trim();
    if(!val){
      phoneEl.value = `${dial} `;
      return;
    }
    if(!val.startsWith('+')){
      phoneEl.value = `${dial} ${val}`;
      return;
    }
    // If starts with + but not with correct dial, don't override user's input
  }
  if(profileCountryInput){
    ['change','blur'].forEach(evt=>profileCountryInput.addEventListener(evt,()=>{
      maybePrefixPhoneWithDialCode(profilePhoneInput, profileCountryInput);
    }));
  }
  const API_BASE_URL = 'http://localhost:3000/api';

  // Load profile from database
  const loadProfile=async()=>{
    try{
      // Check if user is logged in
      const token = localStorage.getItem('userToken');
      const email = localStorage.getItem('userEmail');
      
      if(token && email && email !== 'you@example.com') {
        // Try to load from database with authentication
        const response = await fetch(`${API_BASE_URL}/profile/${encodeURIComponent(email)}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if(response.ok) {
          const data = await response.json();
          if(data && data.email) {
            // Load from database
            if(form){
              // Map database fields to form fields
              const fieldMapping = {
                'first_name': 'FirstName',
                'last_name': 'Last Name',
                'phone': 'phone',
                'address': 'Address',
                'email': 'Email',
                'education': 'Education',
                'country': 'Country',
                'state': 'State'
              };
              
              Object.entries(fieldMapping).forEach(([dbField, formField])=>{
                const input=form.elements.namedItem(formField);
                if(input && 'value' in input && data[dbField]){ 
                  input.value=data[dbField]; 
                }
              });
            }
            if(data.avatar_path){ 
              avatarImg.src = data.avatar_path.startsWith('http') ? data.avatar_path : `${API_BASE_URL}/${data.avatar_path}`;
            }
            const name=[data.first_name||'',data.last_name||''].filter(Boolean).join(' ');
            displayName.textContent=name||'Your name';
            displayEmail.textContent=data.email||'you@example.com';
            return;
          }
        }
      }
      
      // Fallback to localStorage
      const raw=localStorage.getItem(STORAGE_KEY);
      if(!raw) return;
      const data=JSON.parse(raw);
      if(form){
        Object.entries(data.fields||{}).forEach(([k,v])=>{
          const input=form.elements.namedItem(k);
          if(input && 'value' in input){ input.value=v; }
        });
      }
      if(data.avatar){ avatarImg.src=data.avatar; }
      if(data.fields){
        const name=[data.fields.firstName||'',data.fields.surname||''].filter(Boolean).join(' ');
        displayName.textContent=name||'Your name';
        displayEmail.textContent=data.fields.email||'you@example.com';
      }
    }catch(e){ 
      console.error('Failed to load profile',e);
      // Fallback to localStorage on error
      const raw=localStorage.getItem(STORAGE_KEY);
      if(raw) {
        const data=JSON.parse(raw);
        if(data.fields){
          const name=[data.fields.firstName||'',data.fields.surname||''].filter(Boolean).join(' ');
          displayName.textContent=name||'Your name';
          displayEmail.textContent=data.fields.email||'you@example.com';
        }
      }
    }
  };

  // Save profile to database
  const saveProfile=async(avatarDataUrl)=>{
    if(!form) return;
    const fields={};
    Array.from(form.elements).forEach(el=>{
      if(el.name){ fields[el.name]=el.value; }
    });
    
    const name=[fields.firstName||'',fields.surname||''].filter(Boolean).join(' ');
    displayName.textContent=name||'Your name';
    displayEmail.textContent=fields.email||'you@example.com';
    
    // Check if user is logged in
    const token = localStorage.getItem('userToken');
    
    if(token) {
      try {
        // Save to database with authentication
        const formData = new FormData();
        
        // Map form fields to database fields
        const fieldMapping = {
          'FirstName': 'first_name',
          'Last Name': 'last_name',
          'phone': 'phone',
          'Address': 'address',
          'Email': 'email',
          'Education': 'education',
          'Country': 'country',
          'State': 'state'
        };
        
        Object.entries(fieldMapping).forEach(([formField, dbField]) => {
          if(fields[formField]) {
            formData.append(dbField, fields[formField]);
          }
        });
        
        if(avatarDataUrl) {
          // Convert data URL to file for upload
          const response = await fetch(avatarDataUrl);
          const blob = await response.blob();
          const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
          formData.append('avatar', file);
        }
        
        const response = await fetch(`${API_BASE_URL}/profile`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });
        
        if(response.ok) {
          const result = await response.json();
          console.log('Profile saved to database:', result);
          
          // Update stored user info
          if(fields.email) {
            localStorage.setItem('userEmail', fields.email);
          }
          if(name) {
            localStorage.setItem('userName', name);
          }
        } else {
          throw new Error('Failed to save to database');
        }
      } catch(error) {
        console.error('Database save failed, using localStorage:', error);
        // Fallback to localStorage
        const existing=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');
        const payload={
          fields,
          avatar: avatarDataUrl!==undefined ? avatarDataUrl : existing.avatar
        };
        localStorage.setItem(STORAGE_KEY,JSON.stringify(payload));
      }
    } else {
      // User not logged in, save to localStorage only
      const existing=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');
      const payload={
        fields,
        avatar: avatarDataUrl!==undefined ? avatarDataUrl : existing.avatar
      };
      localStorage.setItem(STORAGE_KEY,JSON.stringify(payload));
    }
  };

  if(avatarBtn && avatarInput){
    avatarBtn.addEventListener('click',()=>avatarInput.click());
    avatarInput.addEventListener('change',()=>{
      const file=avatarInput.files && avatarInput.files[0];
      if(!file) return;
      const reader=new FileReader();
      reader.onload=()=>{
        const dataUrl=reader.result;
        avatarImg.src=dataUrl;
        saveProfile(dataUrl);
      };
      reader.readAsDataURL(file);
    });
  }

  // Modal logic for Profile
  const accountLinks=document.querySelectorAll('a[href="#account"], .account');
  const modal=document.getElementById('accountModal');
  const closeEls=modal? modal.querySelectorAll('[data-close],[data-cancel]') : [];
  const openModal=()=>{
    if(!modal) return;
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
    // focus first input after open
    setTimeout(()=>{
      const first=form && form.querySelector('input');
      if(first) first.focus();
    },10);
  };
  const closeModal=()=>{
    if(!modal) return;
    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    const home=document.getElementById('home');
    if(home) home.scrollIntoView({behavior:'smooth',block:'start'});
  };

  accountLinks.forEach(l=>{
    l.addEventListener('click',e=>{ e.preventDefault(); openModal(); });
  });
  closeEls.forEach(el=>el.addEventListener('click',closeModal));
  if(modal){
    modal.addEventListener('click',e=>{ if(e.target.matches('.modal__backdrop')) closeModal(); });
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'&& modal.classList.contains('is-open')) closeModal(); });
  }

  if(form){
    form.addEventListener('submit',e=>{ e.preventDefault(); saveProfile(); closeModal(); });
    form.addEventListener('reset',()=>{
      localStorage.removeItem(STORAGE_KEY);
      avatarImg.removeAttribute('src');
      displayName.textContent='Your name';
      displayEmail.textContent='you@example.com';
    });
  }

  loadProfile();

  // Authentication functions
  function checkAuthStatus() {
    const token = localStorage.getItem('userToken');
    const userEmail = localStorage.getItem('userEmail');
    
    if (token && userEmail) {
      // User is logged in
      accountLink.style.display = 'block';
      loginLink.style.display = 'none';
      // Hide header logout; we use the one inside profile
      if (logoutLink) logoutLink.style.display = 'none';
      
      // Update account link text to User Profile
      accountLink.textContent = 'User Profile';
    } else {
      // User is not logged in
      accountLink.style.display = 'none';
      loginLink.style.display = 'block';
      if (logoutLink) logoutLink.style.display = 'none';
    }
  }

  // Logout function
  function logout() {
    localStorage.removeItem('userToken');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    localStorage.removeItem('rememberMe');
    
    // Clear profile data
    localStorage.removeItem('spower.profile.v1');
    
    checkAuthStatus();
    
    // Redirect to home or show login
    if (window.location.pathname.includes('index.html') || window.location.pathname === '/') {
      window.location.reload();
    } else {
      window.location.href = 'index.html';
    }
  }

  // Logout event listener
  if (logoutLink) {
    logoutLink.addEventListener('click', (e) => {
      e.preventDefault();
      logout();
    });
  }

  // Logout inside profile modal
  if (logoutInProfileBtn) {
    logoutInProfileBtn.addEventListener('click', (e) => {
      e.preventDefault();
      logout();
    });
  }

  // Check authentication status on page load
  checkAuthStatus();

  // Contact form submission
  const contactForm = document.querySelector('.contact-form');
  if(contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(contactForm);
      const data = {
        name: formData.get('name') || contactForm.querySelector('input[type="text"]').value,
        email: formData.get('email') || contactForm.querySelector('input[type="email"]').value,
        message: formData.get('message') || contactForm.querySelector('textarea').value
      };
      
      try {
        const response = await fetch(`${API_BASE_URL}/contact`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data)
        });
        
        if(response.ok) {
          alert('Message sent successfully!');
          contactForm.reset();
        } else {
          throw new Error('Failed to send message');
        }
      } catch(error) {
        console.error('Error sending message:', error);
        alert('Failed to send message. Please try again.');
      }
    });
  }

  // Weather modal wiring
  const weatherModal=document.getElementById('weatherModal');
  const weatherLinks=document.querySelectorAll('a[href="#weather"]');
  const weatherCloseEls=weatherModal? weatherModal.querySelectorAll('[data-close],[data-cancel]') : [];
  const openWeather=()=>{ if(!weatherModal) return; weatherModal.classList.add('is-open'); document.body.classList.add('modal-open'); };
  const closeWeather=()=>{ if(!weatherModal) return; weatherModal.classList.remove('is-open'); document.body.classList.remove('modal-open'); document.getElementById('home').scrollIntoView({behavior:'smooth'}); };
  weatherLinks.forEach(l=>l.addEventListener('click',e=>{e.preventDefault(); openWeather();}));
  weatherCloseEls.forEach(el=>el.addEventListener('click',closeWeather));
  if(weatherModal){
    weatherModal.addEventListener('click',e=>{ if(e.target.matches('.modal__backdrop')) closeWeather(); });
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'&& weatherModal.classList.contains('is-open')) closeWeather(); });
  }

  // Weather search and geolocation
  const searchForm=document.getElementById('weatherSearch');
  const queryInput=document.getElementById('weatherQuery');
  const resultsEl=document.getElementById('weatherResults');
  const useMyLocationBtn=document.getElementById('useMyLocation');

  const geocodeCity=async(query)=>{
    const url=`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
    const res=await fetch(url);
    const data=await res.json();
    if(!data.results || !data.results.length) throw new Error('Place not found');
    const c=data.results[0];
    return {lat:c.latitude, lon:c.longitude, name:`${c.name}, ${c.country}`};
  };

  const fetchWeather=async({lat,lon,name})=>{
    const params=new URLSearchParams({
      latitude:String(lat),
      longitude:String(lon),
      current:"temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,cloud_cover,wind_speed_10m",
      hourly:"temperature_2m,precipitation_probability,rain,cloud_cover,wind_speed_10m",
      daily:"temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      timezone:"auto"
    });
    const url=`https://api.open-meteo.com/v1/forecast?${params.toString()}`;
    const res=await fetch(url);
    const wx=await res.json();
    renderWeather({name, wx});
  };

  const renderWeather=({name,wx})=>{
    const cur=wx.current;
    const daily=wx.daily;
    const hourly=wx.hourly;
    resultsEl.innerHTML=`
      <div class="weather__summary">
        <div class="weather__card">
          <h4>${name}</h4>
          <div style="font-size:40px;font-weight:700">${Math.round(cur.temperature_2m)}°C</div>
          <div class="weather__grid" style="margin-top:10px">
            <div class="weather__metric"><strong>Feels</strong><div>${Math.round(cur.apparent_temperature)}°C</div></div>
            <div class="weather__metric"><strong>Humidity</strong><div>${cur.relative_humidity_2m}%</div></div>
            <div class="weather__metric"><strong>Wind</strong><div>${Math.round(cur.wind_speed_10m)} km/h</div></div>
          </div>
        </div>
        <div class="weather__card">
          <h4>3‑Day Forecast</h4>
          <div class="weather__grid">
            ${daily.time.slice(0,3).map((t,i)=>{
              const max=daily.temperature_2m_max[i];
              const min=daily.temperature_2m_min[i];
              const pop=daily.precipitation_probability_max[i];
              const date=new Date(t);
              const day=date.toLocaleDateString(undefined,{weekday:'short'});
              return `<div class="weather__metric"><strong>${day}</strong><div>${Math.round(max)}° / ${Math.round(min)}°</div><small>Rain ${pop??0}%</small></div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  };

  const handleSearch=async(q)=>{
    try{
      resultsEl.innerHTML='<div class="weather__placeholder">Loading...</div>';
      const loc=await geocodeCity(q);
      await fetchWeather(loc);
    }catch(err){
      resultsEl.innerHTML=`<div class="weather__placeholder">${err.message||'Failed to load weather'}</div>`;
    }
  };

  if(searchForm){
    searchForm.addEventListener('submit',e=>{ e.preventDefault(); const q=queryInput.value.trim(); if(q) handleSearch(q); });
  }
  if(useMyLocationBtn){
    useMyLocationBtn.addEventListener('click',async()=>{
      if(!navigator.geolocation){ resultsEl.innerHTML='<div class="weather__placeholder">Geolocation not supported.</div>'; return; }
      resultsEl.innerHTML='<div class="weather__placeholder">Getting your location…</div>';
      navigator.geolocation.getCurrentPosition(async(pos)=>{
        const lat=pos.coords.latitude; const lon=pos.coords.longitude;
        await fetchWeather({lat,lon,name:'Current location'});
      },(err)=>{
        resultsEl.innerHTML='<div class="weather__placeholder">Permission denied. Try search instead.</div>';
      },{enableHighAccuracy:true,timeout:10000});
    });
  }

  // Chatbot widget
  const chatbotToggle = document.getElementById('chatbotToggle');
  const chatbotPanel = document.getElementById('chatbotPanel');
  const chatbotClose = document.getElementById('chatbotClose');
  const chatbotForm = document.getElementById('chatbotForm');
  const chatbotInput = document.getElementById('chatbotInput');
  const chatbotMessages = document.getElementById('chatbotMessages');
  const chatbotToast = document.getElementById('chatbotToast');
  const chatbotCameraBtn = document.getElementById('chatbotCameraBtn');
  const chatbotCamMenu = document.getElementById('chatbotCamMenu');
  const chatbotOpenCam = document.getElementById('chatbotOpenCam');
  const chatbotUploadBtn = document.getElementById('chatbotUpload');
  const chatbotFile = document.getElementById('chatbotFile');
  const chatbotCamera = document.getElementById('chatbotCamera');
  const chatbotVideo = document.getElementById('chatbotVideo');
  const chatbotCapture = document.getElementById('chatbotCapture');
  const chatbotCloseCam = document.getElementById('chatbotCloseCam');
  let chatbotStream;

  function setChatOpen(open){
    if(!chatbotPanel || !chatbotToggle) return;
    chatbotPanel.style.display = open ? 'block' : 'none';
    chatbotToggle.setAttribute('aria-expanded', String(open));
    chatbotPanel.setAttribute('aria-hidden', String(!open));
    if(open && chatbotInput){ chatbotInput.focus(); }
  }

  function appendMessage(role, text){
    if(!chatbotMessages) return;
    const wrap = document.createElement('div');
    wrap.className = `msg ${role}`;
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.textContent = text;
    wrap.appendChild(bubble);
    chatbotMessages.appendChild(wrap);
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
  }

  function showToast(msg){
    if(!chatbotToast) return;
    chatbotToast.textContent = msg;
    chatbotToast.style.display = 'block';
    setTimeout(()=>{ chatbotToast.style.display = 'none'; }, 1200);
  }

  if(chatbotToggle){
    chatbotToggle.addEventListener('click',()=>{
      const open = chatbotPanel && chatbotPanel.style.display !== 'block';
      setChatOpen(open);
      if(open && chatbotMessages && !chatbotMessages.dataset.greeted){
        chatbotMessages.dataset.greeted = '1';
        appendMessage('bot', 'Namaste! I am your Farmer Assistant. Ask about seeds, soil, fertilizer, pests, disease, watering, or harvesting.');
      }
    });
  }
  if(chatbotClose){ chatbotClose.addEventListener('click',()=>{ setChatOpen(false); try{ localStorage.setItem('spower.chatbot.seen','1'); }catch(_){} }); }

  if(chatbotForm && chatbotInput){
    chatbotForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const text = chatbotInput.value.trim();
      if(!text) return;
      appendMessage('user', text);
      chatbotInput.value = '';
      appendMessage('bot', 'Thinking…');
      try{
        const res = await fetch(`${API_BASE_URL.replace(/\/$/,'')}/chat`,{
          method:'POST',
          headers:{ 'Content-Type':'application/json' },
          body: JSON.stringify({ message: text })
        });
        const data = await res.json();
        // replace last 'Thinking…'
        const last = chatbotMessages.querySelector('.msg.bot:last-child .bubble');
        if(last){ last.textContent = data.reply || 'Sorry, I do not have an answer.'; }
      }catch(err){
        const last = chatbotMessages.querySelector('.msg.bot:last-child .bubble');
        if(last){ last.textContent = 'Network error. Please try again.'; }
      }
    });
  }

  // Auto-open chatbot on first visit, then remember
  try{
    const seen = localStorage.getItem('spower.chatbot.seen') === '1';
    if(!seen && chatbotPanel && chatbotToggle){
      setChatOpen(true);
      if(chatbotMessages && !chatbotMessages.dataset.greeted){
        chatbotMessages.dataset.greeted = '1';
        appendMessage('bot', 'Namaste! I am your Farmer Assistant. Ask about seeds, soil, fertilizer, pests, disease, watering, or harvesting.');
      }
      localStorage.setItem('spower.chatbot.seen','1');
    }
  }catch(_){}

  // Camera handlers
  async function openCamera(){
    try{
      if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
        appendMessage('bot','Camera not supported in this browser.');
        return;
      }
      chatbotStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode:'environment' }, audio:false });
      if(chatbotVideo){ chatbotVideo.srcObject = chatbotStream; }
      if(chatbotCamera){ chatbotCamera.style.display = 'block'; }
    }catch(err){
      appendMessage('bot','Unable to access camera. Please grant permission.');
    }
  }
  function closeCamera(){
    if(chatbotCamera){ chatbotCamera.style.display = 'none'; }
    if(chatbotStream){ chatbotStream.getTracks().forEach(t=>t.stop()); chatbotStream = undefined; }
  }
  function dataUrlToFile(dataUrl, fileName){
    const arr = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length; const u8arr = new Uint8Array(n);
    while(n--){ u8arr[n] = bstr.charCodeAt(n); }
    try { return new File([u8arr], fileName, { type: mime }); } catch(_){ return new Blob([u8arr], { type: mime }); }
  }
  function appendImage(role, src){
    const wrap = document.createElement('div');
    wrap.className = `msg ${role}`;
    const img = document.createElement('img');
    img.src = src; img.alt = 'Captured crop image';
    img.style.maxWidth = '70%'; img.style.borderRadius = '8px'; img.style.border = '1px solid #475569';
    wrap.appendChild(img);
    chatbotMessages.appendChild(wrap);
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
  }

  // Camera menu toggle bottom-left
  function toggleCamMenu(show){ if(!chatbotCamMenu) return; chatbotCamMenu.style.display = show ? 'block' : 'none'; }
  if(chatbotCameraBtn){
    chatbotCameraBtn.addEventListener('click', (e)=>{
      e.stopPropagation();
      const isOpen = chatbotCamMenu && chatbotCamMenu.style.display === 'block';
      toggleCamMenu(!isOpen);
    });
    document.addEventListener('click', (e)=>{
      const within = chatbotCamMenu && (chatbotCamMenu.contains(e.target) || chatbotCameraBtn.contains(e.target));
      if(!within) toggleCamMenu(false);
    });
  }
  if(chatbotOpenCam){ chatbotOpenCam.addEventListener('click', ()=>{ toggleCamMenu(false); openCamera(); }); }
  if(chatbotUploadBtn && chatbotFile){
    chatbotUploadBtn.addEventListener('click', ()=>{ toggleCamMenu(false); chatbotFile.click(); });
    chatbotFile.addEventListener('change', async ()=>{
      const file = chatbotFile.files && chatbotFile.files[0];
      if(!file) return;
      // Preview
      const reader = new FileReader();
      reader.onload = async ()=>{
        const dataUrl = reader.result;
        appendImage('user', dataUrl);
        appendMessage('bot','Uploading…');
        try{
          const form = new FormData();
          form.append('image', file, file.name || 'upload.jpg');
          const uploadRes = await fetch(`${API_BASE_URL.replace(/\/$/,'')}/upload`, { method:'POST', body: form });
          const uploadData = await uploadRes.json();
          const imageUrl = uploadData.url || '';
          const res = await fetch(`${API_BASE_URL.replace(/\/$/,'')}/chat`,{
            method:'POST', headers:{ 'Content-Type':'application/json' },
            body: JSON.stringify({ message: 'Please analyze this crop image for likely pest, disease, or nutrient issues and provide next steps.', imageUrl })
          });
          const data = await res.json();
          const last = chatbotMessages.querySelector('.msg.bot:last-child .bubble');
          if(last){ last.textContent = data.reply || 'Sorry, I could not analyze the image.'; }
        }catch(err){
          const last = chatbotMessages.querySelector('.msg.bot:last-child .bubble');
          if(last){ last.textContent = 'Upload failed. Please try again.'; }
        }
      };
      reader.readAsDataURL(file);
      // reset input so same file can be selected again later
      chatbotFile.value = '';
    });
  }
  if(chatbotCloseCam){ chatbotCloseCam.addEventListener('click', closeCamera); }
  if(chatbotCapture){
    chatbotCapture.addEventListener('click', async ()=>{
      if(!chatbotVideo) return;
      const canvas = document.createElement('canvas');
      const vw = chatbotVideo.videoWidth || 640; const vh = chatbotVideo.videoHeight || 480;
      canvas.width = vw; canvas.height = vh;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(chatbotVideo, 0, 0, vw, vh);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      appendImage('user', dataUrl);
      closeCamera();
      appendMessage('bot','Image captured. Analyzing…');
      try{
        const form = new FormData();
        const file = dataUrlToFile(dataUrl, 'crop.jpg');
        form.append('image', file, 'crop.jpg');
        const uploadRes = await fetch(`${API_BASE_URL.replace(/\/$/,'')}/upload`, { method:'POST', body: form });
        const uploadData = await uploadRes.json();
        const imageUrl = uploadData.url || '';
        // Send a hint to chat about the image
        const res = await fetch(`${API_BASE_URL.replace(/\/$/,'')}/chat`,{
          method:'POST', headers:{ 'Content-Type':'application/json' },
          body: JSON.stringify({ message: 'Please analyze this crop image for likely pest, disease, or nutrient issues and provide next steps.', imageUrl })
        });
        const data = await res.json();
        const last = chatbotMessages.querySelector('.msg.bot:last-child .bubble');
        if(last){ last.textContent = data.reply || 'Sorry, I could not analyze the image.'; }
      }catch(err){
        const last = chatbotMessages.querySelector('.msg.bot:last-child .bubble');
        if(last){ last.textContent = 'Upload failed. Please try again.'; }
      }
    });
  }
});