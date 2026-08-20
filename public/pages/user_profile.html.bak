<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>User Profile</title>
    <style>
/* Profile */
.profile{display:grid;grid-template-columns:320px 1fr;gap:28px;align-items:start}
.profile__left{position:sticky;top:88px;display:grid;justify-items:center;gap:12px;padding:16px;border-radius:14px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.08)}
.profile__back{justify-self:start}
.avatar{width:220px;height:220px;border-radius:50%;border:6px solid #2ccc73;display:grid;place-items:center;background:#0a2514 url('') center/cover no-repeat;overflow:hidden;box-shadow:var(--shadow)}
.avatar img{width:100%;height:100%;object-fit:cover}
.profile__name-email{text-align:center}
.muted{color:#b7d7b0}
.profile__right{background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:20px}
.profile__form{display:grid;gap:14px;margin-top:8px}
.profile__actions{display:flex;gap:10px;justify-content:flex-end;margin-top:6px}
@media (max-width: 960px){
  .grid-3{grid-template-columns:1fr 1fr}
  .profile{grid-template-columns:1fr;}
  .profile__left{position:static;justify-items:center;grid-auto-flow:row}
  .avatar{width:160px;height:160px}
}
@media (max-width: 740px){
  .socials{left:auto;right:12px;top:auto;bottom:20px;transform:none;flex-direction:row}
  .nav__toggle{display:flex}
  .nav__list{position:fixed;inset:60px 16px auto;display:none;flex-direction:column;background:rgba(0,0,0,.85);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:16px}
  .nav__list.is-open{display:flex}
  .header-inner{padding:12px 0}
  .form-row{grid-template-columns:1fr}
  .grid-3{grid-template-columns:1fr}
    @media(max-width:960px){
  .weather__summary{grid-template-columns:1fr}
  .weather__grid{grid-template-columns:1fr 1fr}
}

@media(max-width:640px){
  .weather__grid{grid-template-columns:1fr}
  /* Profile modal and form mobile improvements */
  .modal__dialog {
    max-width: 99vw;
    margin: 3vh auto;
    padding: 0 2vw;
  }
  input, textarea, select { font-size:16px }
  .profile__right, .profile__left {
    padding: 10px;
    border-radius: 8px;
  }
  .profile__form {
    gap: 8px;
  }
  .avatar {
    width: 90vw;
    max-width: 120px;
    height: 90vw;
    max-height: 120px;
    border-width: 4px;
  }
  .profile__actions {
    flex-direction: column;
    gap: 6px;
    align-items: stretch;
  }
  .btn, .btn--primary, .btn--ghost {
    width: 100%;
    min-width: 0;
    font-size: 1rem;
    padding: 10px 0;
  }
  .profile__name-email {
    font-size: 1rem;
  }
}

    </style>
</head>
<body>
   
<!-- Profile modal -->
 <div id="accountModal" class="modal" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="accountTitle">
  <div class="modal__backdrop" data-close></div>
  <div class="modal__dialog" role="document">
    
    <div class="container profile">
      <div class="profile__left">
        <div class="avatar" id="avatarPreview" role="img" aria-label="User avatar">
          <img id="avatarImg" alt="Avatar"/>
        </div>
        <input id="avatarInput" type="file" accept="image/*" class="hidden"/>
        <button class="btn btn--primary" id="avatarBtn">Upload photo</button>
        <div class="profile__name-email">
          <h4 id="displayName">Your name</h4>
          <p id="displayEmail" class="muted">you@example.com</p>
        </div>
      </div>

      <div class="profile__right">
        <h3 id="accountTitle">Profile Settings</h3>
        <form id="profileForm" class="profile__form" autocomplete="on">
          <div class="form-row">
            <label>
              <span>Name</span>
              <input name="FirstName" type="text" placeholder="First name">
            </label>
            <label>
              <span>Last Name</span>
              <input name="Last Name" type="text" placeholder="Last Name">
            </label>
          </div>
          <label>
            <span>Phone Number</span>
            <input name="phone" type="tel" inputmode="tel" placeholder="enter Phone Number">
          </label>
          <label>
            <span>Address</span>
            <input name="Address" type="text" placeholder="enter Address">
          </label>
          <label>
            <span>Email ID</span>
            <input name="Email" type="email" placeholder="Enter Email ID">
          </label>
          <label>
            <span>Education</span>
            <input name="Education" type="text" placeholder="Education">
          </label>
          <div class="form-row">
            <label>
              <span>Country</span>
              <input name="Country" type="text" placeholder="country">
            </label>
            <label>
              <span>State/Region</span>
              <input name="State" type="text" placeholder="State">
            </label>
          </div>
          <div class="profile__actions">
            <button type="button" class="btn btn--ghost" data-cancel>Cancel</button>
            <button type="submit" class="btn btn--primary">Save Profile</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</div>

<script>// Profile: avatar upload and localStorage persistence
  const form=document.getElementById('profileForm');
  const avatarInput=document.getElementById('avatarInput');
  const avatarBtn=document.getElementById('avatarBtn');
  const avatarImg=document.getElementById('avatarImg');
  const displayName=document.getElementById('displayName');
  const displayEmail=document.getElementById('displayEmail');

  const STORAGE_KEY='spower.profile.v1';

  const loadProfile=()=>{
    try{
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
    }catch(e){ console.error('Failed to load profile',e); }
  };

  const saveProfile=(avatarDataUrl)=>{
    if(!form) return;
    const fields={};
    Array.from(form.elements).forEach(el=>{
      if(el.name){ fields[el.name]=el.value; }
    });
    const name=[fields.firstName||'',fields.surname||''].filter(Boolean).join(' ');
    displayName.textContent=name||'Your name';
    displayEmail.textContent=fields.email||'you@example.com';
    const existing=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');
    const payload={
      fields,
      avatar: avatarDataUrl!==undefined ? avatarDataUrl : existing.avatar
    };
    localStorage.setItem(STORAGE_KEY,JSON.stringify(payload));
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
</script>
</body>
</html>
