
/* =====================================================
   PLSP STUDENT PORTAL v2 — CORRECTED app.js
   Backend: Node.js / Express
   Database: Aiven MySQL
   Hosting: Render
   ===================================================== */

/* =====================================================
   API CONFIGURATION
   ===================================================== */

var API_BASE = 'https://plsp-one-nt6i.onrender.com';

async function apiRequest(action, body) {
  var options = {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' }
  };

  if (body !== undefined && body !== null) {
    options.body = JSON.stringify(body);
  }

  var response;

  try {
    response = await fetch(
      API_BASE + '/api?action=' + encodeURIComponent(action),
      options
    );
  } catch (error) {
    throw new Error('Cannot connect to the server. Check your internet connection or Render deployment.');
  }

  var responseText = await response.text();
  var data;

  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch (error) {
    throw new Error(
      'The server returned an invalid response. HTTP Status: ' +
      response.status +
      '. Check your Render server logs.'
    );
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'Request failed. HTTP Status: ' + response.status);
  }

  return data;
}

/* =====================================================
   SEMESTER DATA
   ===================================================== */

var SEMESTERS = {
  '1st-2526': {
    label: '1st Sem 2025-26',
    grades: [
      {code:'IT 301',subject:'Data Structures & Algorithms',units:3,prelim:88,midterm:91,final:90,grade:'1.50'},
      {code:'IT 302',subject:'Web Development',units:3,prelim:93,midterm:95,final:94,grade:'1.25'},
      {code:'IT 303',subject:'Database Management Systems',units:3,prelim:82,midterm:84,final:83,grade:'2.00'},
      {code:'MATH 201',subject:'Discrete Mathematics',units:3,prelim:79,midterm:80,final:79,grade:'2.25'},
      {code:'HUM 101',subject:'Contemporary World',units:3,prelim:86,midterm:87,final:86,grade:'1.75'},
      {code:'PE 201',subject:'Physical Education 2',units:2,prelim:97,midterm:98,final:98,grade:'1.00'}
    ],
    schedule: [
      {code:'IT 301',day:'Mon / Thu',time:'7:30 - 9:00 AM',room:'IT Lab 1',instructor:'Prof. Reyes'},
      {code:'IT 302',day:'Tue / Fri',time:'9:00 - 10:30 AM',room:'IT Lab 2',instructor:'Prof. Santos'},
      {code:'IT 303',day:'Mon / Wed',time:'10:30 - 12:00 NN',room:'Rm 201',instructor:'Prof. Garcia'},
      {code:'MATH 201',day:'Tue / Thu',time:'1:00 - 2:30 PM',room:'Rm 105',instructor:'Prof. Cruz'},
      {code:'HUM 101',day:'Wed / Fri',time:'2:30 - 4:00 PM',room:'Rm 302',instructor:'Prof. Mendoza'},
      {code:'PE 201',day:'Saturday',time:'7:00 - 9:00 AM',room:'Gym',instructor:'Coach Rivera'}
    ],
    gwa:'1.75', enrolled:6
  },

  '2nd-2425': {
    label:'2nd Sem 2024-25',
    grades:[
      {code:'IT 201',subject:'Object-Oriented Programming',units:3,prelim:85,midterm:88,final:87,grade:'1.75'},
      {code:'IT 202',subject:'Computer Networks',units:3,prelim:80,midterm:82,final:81,grade:'2.00'},
      {code:'IT 203',subject:'Operating Systems',units:3,prelim:90,midterm:92,final:91,grade:'1.50'},
      {code:'MATH 101',subject:'Calculus',units:3,prelim:76,midterm:77,final:76,grade:'2.50'},
      {code:'ENG 102',subject:'Technical Writing',units:3,prelim:88,midterm:90,final:89,grade:'1.50'},
      {code:'PE 102',subject:'Physical Education 1',units:2,prelim:95,midterm:96,final:96,grade:'1.00'}
    ],
    schedule:[
      {code:'IT 201',day:'Mon / Wed',time:'7:30 - 9:00 AM',room:'IT Lab 1',instructor:'Prof. Dela Cruz'},
      {code:'IT 202',day:'Tue / Thu',time:'9:00 - 10:30 AM',room:'IT Lab 3',instructor:'Prof. Bautista'},
      {code:'IT 203',day:'Mon / Fri',time:'1:00 - 2:30 PM',room:'Rm 204',instructor:'Prof. Aquino'},
      {code:'MATH 101',day:'Tue / Thu',time:'2:30 - 4:00 PM',room:'Rm 101',instructor:'Prof. Lim'},
      {code:'ENG 102',day:'Wed / Fri',time:'10:30 - 12:00 NN',room:'Rm 305',instructor:'Prof. Torres'},
      {code:'PE 102',day:'Saturday',time:'7:00 - 9:00 AM',room:'Gym',instructor:'Coach Rivera'}
    ],
    gwa:'1.71',enrolled:6
  },

  '1st-2425': {
    label:'1st Sem 2024-25',
    grades:[
      {code:'IT 101',subject:'Introduction to Computing',units:3,prelim:92,midterm:94,final:93,grade:'1.25'},
      {code:'IT 102',subject:'Programming Fundamentals',units:3,prelim:89,midterm:91,final:90,grade:'1.50'},
      {code:'MATH 11',subject:'College Algebra',units:3,prelim:83,midterm:85,final:84,grade:'1.75'},
      {code:'ENG 101',subject:'Purposive Communication',units:3,prelim:88,midterm:90,final:89,grade:'1.50'},
      {code:'SCI 101',subject:'Natural Science',units:3,prelim:81,midterm:83,final:82,grade:'2.00'},
      {code:'PE 101',subject:'Movement Enhancement',units:2,prelim:96,midterm:97,final:97,grade:'1.00'}
    ],
    schedule:[],
    gwa:'1.50',enrolled:6
  }
};

var currentSem = '1st-2526';

/* =====================================================
   GLOBAL STATE
   ===================================================== */

var users = [
  {
    id:'24-12345',
    name:'Juan dela Cruz',
    course:'BS Information Technology',
    year:'2nd Year',
    sec:'A',
    pw:'plsp123'
  }
];

var curUser = null;
var cart = [];
var transactions = [];
var selectedDoc = 'TOR';
var productImages = {};
var selectedSize = '';
var currentProductId = null;

/* Restore previously cached demo profile only */
try {
  var savedUser = JSON.parse(localStorage.getItem('plsp_demo_user') || 'null');

  if (savedUser && savedUser.id) {
    var knownUser = users.find(function(u) {
      return u.id === savedUser.id;
    });

    if (knownUser) Object.assign(knownUser, savedUser);
  }
} catch (e) {
  console.warn('Could not restore cached profile.', e);
}

/* =====================================================
   PRODUCTS
   ===================================================== */

var products = [
  {
    id:1,name:'PLSP PE Uniform Set',cat:'pe',price:450,emoji:'👕',img:'PE.png',
    desc:'Official PLSP PE uniform set. Includes PE shirt and pants with embroidered PLSP logo.',
    longDesc:'Official Physical Education uniform made from breathable fabric. Includes PE shirt and pants with the PLSP crest.',
    sizes:['XS','S','M','L','XL','XXL'],stock:45,tags:['PE','Official','Required']
  },
  {
    id:2,name:'PLSP ID Lace / Lanyard',cat:'id',price:65,emoji:'🏷️',img:'Lace.png',
    desc:'Sublimated PLSP branded lanyard for your school ID.',
    longDesc:'Official PLSP ID lace made from durable polyester with a metal clip attachment.',
    sizes:['One Size'],stock:200,tags:['ID','Accessory']
  },
  {
    id:3,name:'PLSP Blouse (Female)',cat:'uniform',price:300,emoji:'👚',img:'blouse.png',
    desc:'Embroidered formal uniform blouse for female students.',
    longDesc:'Official PLSP female uniform blouse with embroidered school emblem.',
    sizes:['XS','S','M','L','XL','XXL'],stock:30,tags:['Uniform','Female','Official']
  },
  {
    id:4,name:'PLSP Polo Shirt (Male)',cat:'uniform',price:380,emoji:'👔',img:'Polo-men.png',
    desc:'Embroidered formal uniform polo for male students.',
    longDesc:'Official PLSP male uniform polo shirt with embroidered school emblem.',
    sizes:['XS','S','M','L','XL','XXL'],stock:40,tags:['Uniform','Male','Official']
  },
  {
    id:5,name:'PLSP Slacks / Pants',cat:'uniform',price:320,emoji:'👖',img:'pants.png',
    desc:'Official school formal pants for all students.',
    longDesc:'Official PLSP uniform pants made from durable formal fabric.',
    sizes:['26','27','28','29','30','31','32','33','34','36'],stock:35,tags:['Uniform','Official']
  },
  {
    id:6,name:'PLSP Skirt (Female)',cat:'uniform',price:280,emoji:'👗',img:'skirt.png',
    desc:'Official school formal skirt for female students.',
    longDesc:'Official PLSP uniform skirt for female students.',
    sizes:['XS','S','M','L','XL','XXL'],stock:28,tags:['Uniform','Female','Official']
  },
  {
    id:7,name:'PLSP Notebook Set',cat:'supplies',price:95,emoji:'📓',img:'notebook.png',
    desc:'3-piece PLSP branded notebook set.',
    longDesc:'A set of three PLSP branded notebooks for everyday academic use.',
    sizes:['Standard (3pcs)'],stock:150,tags:['Supplies','Stationery']
  },
  {
    id:8,name:'PLSP Ballpen Set',cat:'supplies',price:45,emoji:'✏️',img:'pen.png',
    desc:'Branded ballpen set — blue, black, and red (3 pieces).',
    longDesc:'A set of three PLSP branded ballpens.',
    sizes:['Set of 3'],stock:300,tags:['Supplies','Stationery']
  },
  {
    id:9,name:'PLSP Tote Bag',cat:'supplies',price:220,emoji:'👜',img:'tote.png',
    desc:'Eco-friendly canvas tote bag with PLSP branding.',
    longDesc:'A canvas tote bag printed with the PLSP logo.',
    sizes:['One Size'],stock:80,tags:['Supplies','Eco-friendly']
  },
  {
    id:10,name:'PE Rubber Shoes',cat:'pe',price:850,emoji:'👟',img:'shoes.jpg',
    desc:'Recommended PE footwear for all physical education activities.',
    longDesc:'Rubber shoes with non-slip soles and breathable mesh upper.',
    sizes:['5','6','7','8','9','10','11','12'],stock:25,tags:['PE','Footwear']
  }
];

/* =====================================================
   LOADING SCREEN
   ===================================================== */

window.addEventListener('load',function() {
  setTimeout(function() {
    var ls = document.getElementById('loading-screen');
    if (ls) ls.classList.add('hide');

    setTimeout(function() {
      if (ls) ls.remove();
    },500);
  },2000);
});

/* =====================================================
   LOADER
   ===================================================== */

function showLoader() {
  var el = document.getElementById('mini-loader');
  if (el) el.classList.add('show');
}

function hideLoader() {
  var el = document.getElementById('mini-loader');
  if (el) el.classList.remove('show');
}

/* =====================================================
   TOAST
   ===================================================== */

function toast(msg,type,icon) {
  type = type || 'default';
  icon = icon || '✓';

  var wrap = document.getElementById('toast-wrap');
  if (!wrap) {
    console.log(msg);
    return;
  }

  var el = document.createElement('div');
  el.className = 'toast toast-' + type;

  var iconEl = document.createElement('span');
  iconEl.className = 'toast-icon';
  iconEl.textContent = icon;

  var msgEl = document.createElement('span');
  msgEl.textContent = msg;

  el.appendChild(iconEl);
  el.appendChild(msgEl);
  wrap.appendChild(el);

  setTimeout(function() {
    el.classList.add('out');
    setTimeout(function() {
      if (el.parentNode) el.parentNode.removeChild(el);
    },300);
  },3000);
}

/* =====================================================
   MODAL
   ===================================================== */

function showModal(icon,title,msg,onOk) {
  setTxt('m-icon',icon);
  setTxt('m-title',title);

  var msgEl = document.getElementById('m-msg');
  if (msgEl) msgEl.textContent = msg;

  var backdrop = document.getElementById('modal-backdrop');
  if (backdrop) backdrop.classList.add('show');

  window._modalOk = onOk || null;
}

function closeModal() {
  var backdrop = document.getElementById('modal-backdrop');
  if (backdrop) backdrop.classList.remove('show');

  if (window._modalOk) {
    var callback = window._modalOk;
    window._modalOk = null;
    callback();
  }
}

/* =====================================================
   NAVIGATION
   ===================================================== */

function go(id) {
  document.querySelectorAll('.screen').forEach(function(s) {
    s.classList.remove('show');
  });

  var target = document.getElementById(id);
  if (target) target.classList.add('show');
}

function sec(id) {
  document.querySelectorAll('#pg-app .sec').forEach(function(s) {
    s.classList.remove('show');
  });

  document.querySelectorAll('#pg-app .sb-item').forEach(function(n) {
    n.classList.remove('active');
  });

  var el = document.getElementById('sec-' + id);
  if (el) el.classList.add('show');

  var labels = {
    dashboard:'Dashboard',
    academic:'Academic Records',
    store:'School Store',
    cart:'Cart & Checkout',
    documents:'Document Requests',
    profile:'My Profile'
  };

  setTxt('topbar-title',labels[id] || id);

  document.querySelectorAll('#pg-app .sb-item[data-sec="' + id + '"]').forEach(function(n) {
    n.classList.add('active');
  });

  if (id === 'store') renderStore('all');
  if (id === 'cart') renderCart();
  if (id === 'profile') renderProfile();
  if (id === 'academic') renderAcademic();
  if (id === 'documents') renderMyRequests();

  closeSb();
}

function adSec(id) {
  document.querySelectorAll('#pg-admin .sec').forEach(function(s) {
    s.classList.remove('show');
  });

  document.querySelectorAll('.admin-tab').forEach(function(t) {
    t.classList.remove('active');
  });

  document.querySelectorAll('#pg-admin .sb-item').forEach(function(n) {
    n.classList.remove('active');
  });

  var el = document.getElementById(id);
  if (el) el.classList.add('show');

  document.querySelectorAll('[data-admin-sec="' + id + '"]').forEach(function(n) {
    n.classList.add('active');
  });

  if (id === 'a-products') renderAdminProds();
  if (id === 'a-overview') updateAdminStats();
  if (id === 'a-requests') {
    renderAdminDocRequests();
    updateAdminDocBadge();
  }
  if (id === 'a-modules') {
    renderAdminModules();
    updateAdminModSubjFilter();
  }
}

/* =====================================================
   AUTHENTICATION
   ===================================================== */

function validateStudentId(id) {
  return /^\d{2}-\d{5}$/.test(id);
}

function checkPwStrength(pw) {
  var score = 0;

  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  var bar = document.getElementById('pw-bar-fill');
  var lbl = document.getElementById('pw-label');

  if (!bar) return;

  var widths = ['0%','25%','50%','75%','100%'];
  var colors = ['#ccc','#e53935','#fb8c00','#1976d2','#2e7d32'];
  var labels = ['','Weak','Fair','Good','Strong'];

  bar.style.width = widths[score];
  bar.style.background = colors[score];

  if (lbl) lbl.textContent = labels[score];
}

async function doLogin() {
  var id = document.getElementById('li-id').value.trim();
  var pw = document.getElementById('li-pw').value;
  var err = document.getElementById('li-err');

  err.classList.remove('on');

  if (!id || !pw) {
    err.textContent = 'Please fill in all fields.';
    err.classList.add('on');
    return;
  }

  if (!validateStudentId(id)) {
    err.textContent = 'Student ID must follow XX-XXXXX (example: 24-12345).';
    err.classList.add('on');
    document.getElementById('li-id').classList.add('invalid');
    return;
  }

  document.getElementById('li-id').classList.remove('invalid');

  showLoader();

  try {
    var data = await apiRequest('login',{
      student_id:id,
      password:pw
    });

    if (!data.user) {
      throw new Error('Login succeeded but the server did not return user information.');
    }

    curUser = data.user;

    /* Normalize user fields returned by backend */
    curUser.id = curUser.id || curUser.student_id;
    curUser.year = curUser.year || curUser.year_level || '';
    curUser.sec = curUser.sec || curUser.section || 'A';

    var existing = users.find(function(u) {
      return u.id === curUser.id;
    });

    if (existing) {
      Object.assign(existing,curUser);
    } else {
      users.push(curUser);
    }

    loadUI();
    go('pg-app');
    sec('dashboard');
    updateDashStats();
    renderNotifBadge();

    toast('Welcome back, ' + curUser.name.split(' ')[0] + '!','green','👋');

  } catch (e) {
    err.textContent = e.message || 'Unable to sign in.';
    err.classList.add('on');
  } finally {
    hideLoader();
  }
}

async function doRegister() {
  var id = document.getElementById('rg-id').value.trim();
  var name = document.getElementById('rg-name').value.trim();
  var course = document.getElementById('rg-course').value;
  var year = document.getElementById('rg-year').value;
  var section = document.getElementById('rg-sec').value.trim() || 'A';
  var pw = document.getElementById('rg-pw').value;
  var pw2 = document.getElementById('rg-pw2').value;
  var err = document.getElementById('rg-err');

  err.classList.remove('on');

  if (!id || !name || !course || !year || !pw) {
    err.textContent = 'Please fill in all required fields.';
    err.classList.add('on');
    return;
  }

  if (!validateStudentId(id)) {
    err.textContent = 'Student ID must follow XX-XXXXX (example: 24-12345).';
    err.classList.add('on');
    return;
  }

  if (pw.length < 6) {
    err.textContent = 'Password must be at least 6 characters.';
    err.classList.add('on');
    return;
  }

  if (pw !== pw2) {
    err.textContent = 'Passwords do not match.';
    err.classList.add('on');
    return;
  }

  try {
    await apiRequest('register',{
      student_id:id,
      name:name,
      course:course,
      year_level:year,
      section:section,
      password:pw
    });

    showModal(
      '🎉',
      'Registration Successful',
      'Your account has been registered. You can now log in using your Student ID and password.',
      function() {
        showAuthForm('login');
      }
    );

  } catch (e) {
    err.textContent = e.message || 'Registration failed. Please try again.';
    err.classList.add('on');
  }
}

/*
  DEMO ADMIN LOGIN ONLY.

  For production, replace this with server-side admin
  authentication. Never keep real admin passwords here.
*/

function doAdminLogin() {
  var username = document.getElementById('al-u').value.trim();
  var password = document.getElementById('al-pw').value;
  var err = document.getElementById('al-err');

  err.classList.remove('on');

  if (!username || !password) {
    err.textContent = 'Enter your credentials.';
    err.classList.add('on');
    return;
  }

  showLoader();

  setTimeout(function() {
    hideLoader();

    if (username === 'admin' && password === 'admin123') {
      go('pg-admin');
      updateAdminStats();
      adSec('a-overview');
    } else {
      err.textContent = 'Invalid username or password.';
      err.classList.add('on');
    }
  },500);
}

async function doLogout() {
  try {
    await apiRequest('logout');
  } catch (e) {
    console.error('Logout error:',e);
  }

  curUser = null;
  cart = [];

  updateCartBadge();
  go('pg-login');
  showAuthForm('login');

  toast('You have been logged out.','default','👋');
}

function showAuthForm(form) {
  var login = document.getElementById('form-login');
  var register = document.getElementById('form-register');

  if (!login || !register) return;

  if (form === 'login') {
    register.classList.add('hidden');
    login.classList.remove('hidden');
    login.classList.add('entering');

    setTimeout(function() {
      login.classList.remove('entering');
    },400);
  } else {
    login.classList.add('hidden');
    register.classList.remove('hidden');
    register.classList.add('entering');

    setTimeout(function() {
      register.classList.remove('entering');
    },400);
  }
}

function loadUI() {
  if (!curUser) return;

  var initials = curUser.name.split(' ').map(function(w) {
    return w[0];
  }).join('').substring(0,2).toUpperCase();

  setTxt('sb-av',initials);
  setTxt('sb-name',curUser.name);
  setTxt('sb-course',(curUser.course || '') + ' · ' + (curUser.year || ''));
  setTxt('welcome-name',curUser.name.split(' ')[0]);

  updateCartBadge();
}

function setTxt(id,value) {
  var el = document.getElementById(id);
  if (el) el.textContent = value;
}

/* =====================================================
   SEMESTER
   ===================================================== */

function onSemChange(value) {
  currentSem = value;

  var sem = SEMESTERS[value];
  if (!sem) return;

  setTxt('stat-enrolled',sem.enrolled);
  setTxt('stat-gwa',sem.gwa);

  var academic = document.getElementById('sec-academic');
  if (academic && academic.classList.contains('show')) {
    renderAcademic();
  }

  currentModSem = value;

  document.querySelectorAll('.mod-sem-btn').forEach(function(btn) {
    btn.classList.toggle('active',btn.dataset.sem === value);
  });

  var modulePanel = document.getElementById('dpanel-modules');

  if (modulePanel && modulePanel.style.display !== 'none') {
    closeModFolder();
    renderSubjectFolders();
  }

  toast('Switched to ' + sem.label,'green','📅');
}

/* =====================================================
   ACADEMIC RECORDS
   ===================================================== */

function renderAcademic() {
  var sem = SEMESTERS[currentSem];
  if (!sem) return;

  var gradeBody = document.getElementById('grades-body');

  if (gradeBody) {
    gradeBody.innerHTML = sem.grades.map(function(g) {
      var grade = parseFloat(g.grade);
      var cls = grade <= 1.5 ? 'grade-1' : grade <= 2 ? 'grade-2' : 'grade-3';

      return '<tr>' +
        '<td>' + g.code + '</td>' +
        '<td>' + g.subject + '</td>' +
        '<td style="text-align:center">' + g.units + '</td>' +
        '<td style="text-align:center">' + g.prelim + '</td>' +
        '<td style="text-align:center">' + g.midterm + '</td>' +
        '<td style="text-align:center">' + g.final + '</td>' +
        '<td><span class="grade ' + cls + '">' + g.grade + '</span></td>' +
      '</tr>';
    }).join('');

    setTxt('gwa-badge','GWA: ' + sem.gwa);
  }

  var scheduleBody = document.getElementById('sched-body');

  if (scheduleBody) {
    if (!sem.schedule || !sem.schedule.length) {
      scheduleBody.innerHTML =
        '<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-muted)">Schedule not available for this semester.</td></tr>';
    } else {
      scheduleBody.innerHTML = sem.schedule.map(function(s) {
        return '<tr>' +
          '<td>' + s.code + '</td>' +
          '<td>' + s.day + '</td>' +
          '<td>' + s.time + '</td>' +
          '<td>' + s.room + '</td>' +
          '<td>' + s.instructor + '</td>' +
        '</tr>';
      }).join('');
    }
  }
}

function swTab(tab) {
  var grades = document.getElementById('tab-grades');
  var schedule = document.getElementById('tab-schedule');

  if (grades) grades.style.display = tab === 'grades' ? 'block' : 'none';
  if (schedule) schedule.style.display = tab === 'schedule' ? 'block' : 'none';

  document.querySelectorAll('.tab-btn').forEach(function(btn) {
    btn.classList.toggle('active',btn.dataset.tab === tab);
  });
}

/* =====================================================
   SCHOOL STORE
   ===================================================== */

function renderStore(category) {
  var items = category === 'all'
    ? products
    : products.filter(function(p) {
        return p.cat === category;
      });

  var grid = document.getElementById('store-grid');
  if (!grid) return;

  grid.innerHTML = items.map(function(p) {
    var image = productImages[p.id] || p.img;

    var imageHtml = image
      ? '<img src="' + image + '" alt="' + p.name + '" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'">' +
        '<span class="prod-emoji" style="display:none">' + p.emoji + '</span>'
      : '<span class="prod-emoji">' + p.emoji + '</span>';

    var stockBadge = p.stock > 20
      ? '<span class="prod-stock in-stock">In Stock</span>'
      : p.stock > 0
        ? '<span class="prod-stock low-stock">Only ' + p.stock + ' left</span>'
        : '<span class="prod-stock no-stock">Out of Stock</span>';

    return '<div class="product-card" onclick="openProductModal(' + p.id + ')">' +
      '<div class="product-img-wrap" id="pimg-' + p.id + '">' + imageHtml + '</div>' +
      '<div class="prod-body">' +
        '<div class="prod-name">' + p.name + '</div>' +
        '<div class="prod-desc">' + p.desc + '</div>' +
        '<div class="prod-footer">' +
          '<div class="prod-price">&#8369;' + p.price.toFixed(2) + '</div>' +
          stockBadge +
        '</div>' +
        '<button class="prod-add" onclick="event.stopPropagation();addCart(' + p.id + ')" ' +
          (p.stock <= 0 ? 'disabled style="opacity:.5;cursor:not-allowed"' : '') +
        '>&#128722; Add to Cart</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

function filterStore(category,element) {
  document.querySelectorAll('.chip').forEach(function(c) {
    c.classList.remove('active');
  });

  if (element) element.classList.add('active');
  renderStore(category);
}

function uploadProductImg(productId,input) {
  if (!input.files || !input.files[0]) return;

  var file = input.files[0];

  if (!file.type.startsWith('image/')) {
    toast('Please select an image file.','amber','⚠️');
    input.value = '';
    return;
  }

  var reader = new FileReader();

  reader.onload = function(e) {
    productImages[productId] = e.target.result;

    var wrapper = document.getElementById('pimg-' + productId);

    if (wrapper) {
      var img = wrapper.querySelector('img');
      var emoji = wrapper.querySelector('.prod-emoji');

      if (emoji) emoji.style.display = 'none';

      if (img) {
        img.src = e.target.result;
        img.style.display = '';
      } else {
        img = document.createElement('img');
        img.src = e.target.result;
        wrapper.insertBefore(img,wrapper.firstChild);
      }
    }

    toast('Product photo updated!','green','🖼️');
  };

  reader.readAsDataURL(file);
}

/* =====================================================
   PRODUCT QUICK VIEW
   ===================================================== */

function openProductModal(pid) {
  var p = products.find(function(x) {
    return x.id === pid;
  });

  if (!p) return;

  currentProductId = pid;
  selectedSize = p.sizes.length === 1 ? p.sizes[0] : '';

  var image = productImages[p.id] || p.img;

  var categories = {
    pe:'PE Gear',
    id:'ID & Lanyards',
    uniform:'Uniforms',
    supplies:'Supplies'
  };

  var stockLabel = p.stock > 20
    ? '<span class="pv-stock-in">&#10003; In Stock (' + p.stock + ' available)</span>'
    : p.stock > 0
      ? '<span class="pv-stock-low">&#9888; Low Stock — Only ' + p.stock + ' left</span>'
      : '<span class="pv-stock-out">&#10005; Out of Stock</span>';

  var tags = p.tags.map(function(t) {
    return '<span class="pv-tag">' + t + '</span>';
  }).join('');

  var sizes = '';

  if (p.sizes.length) {
    var label = (p.cat === 'uniform' || p.cat === 'pe') ? 'Select Size' : 'Variant';

    sizes = '<div class="pv-section">' +
      '<div class="pv-section-label">' + label + '</div>' +
      '<div class="pv-sizes" id="pv-sizes">' +
      p.sizes.map(function(s) {
        return '<button class="pv-size-btn ' +
          (p.sizes.length === 1 ? 'active' : '') +
          '" onclick="selectSize(this,\'' + s + '\')">' + s + '</button>';
      }).join('') +
      '</div></div>';
  }

  var imageContent = image
    ? '<img src="' + image + '" alt="' + p.name + '" class="pv-main-img" onerror="this.style.display=\'none\';document.getElementById(\'pv-emoji-fallback\').style.display=\'flex\'">' +
      '<div id="pv-emoji-fallback" class="pv-emoji-fallback" style="display:none">' + p.emoji + '</div>'
    : '<div id="pv-emoji-fallback" class="pv-emoji-fallback">' + p.emoji + '</div>';

  document.getElementById('pv-image-area').innerHTML = imageContent;
  setTxt('pv-category',categories[p.cat] || p.cat);
  setTxt('pv-title',p.name);
  setTxt('pv-price','P' + p.price.toFixed(2));

  var stockElement = document.getElementById('pv-stock-label');
  if (stockElement) stockElement.innerHTML = stockLabel;

  setTxt('pv-short-desc',p.desc);
  setTxt('pv-long-desc',p.longDesc || p.desc);

  var tagElement = document.getElementById('pv-tags');
  if (tagElement) tagElement.innerHTML = tags;

  var sizeElement = document.getElementById('pv-sizes-container');
  if (sizeElement) sizeElement.innerHTML = sizes;

  var btn = document.getElementById('pv-add-cart-btn');

  if (p.stock <= 0) {
    btn.disabled = true;
    btn.style.opacity = '.5';
    btn.style.cursor = 'not-allowed';
    btn.textContent = 'Out of Stock';
  } else {
    btn.disabled = false;
    btn.style.opacity = '';
    btn.style.cursor = '';
    btn.innerHTML = '&#128722; Add to Cart';
  }

  document.getElementById('product-modal').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeProductModal() {
  var modal = document.getElementById('product-modal');
  if (modal) modal.classList.remove('show');

  document.body.style.overflow = '';
  currentProductId = null;
  selectedSize = '';
}

function selectSize(button,size) {
  document.querySelectorAll('#pv-sizes .pv-size-btn').forEach(function(b) {
    b.classList.remove('active');
  });

  button.classList.add('active');
  selectedSize = size;
}

function addCartFromModal() {
  if (!currentProductId) return;

  var p = products.find(function(x) {
    return x.id === currentProductId;
  });

  if (!p || p.stock <= 0) return;

  if (p.sizes.length > 1 && !selectedSize) {
    var sizeBox = document.getElementById('pv-sizes');

    if (sizeBox) {
      sizeBox.classList.remove('shake');
      void sizeBox.offsetWidth;
      sizeBox.classList.add('shake');
    }

    toast('Please select a size first.','amber','⚠️');
    return;
  }

  addProductToCart(p,selectedSize);
  closeProductModal();
}

function addProductToCart(product,size) {
  if (!product || product.stock <= 0) {
    toast('This product is out of stock.','amber','⚠️');
    return;
  }

  var cartKey = product.id + '|' + (size || '');

  var existing = cart.find(function(item) {
    return item.cartKey === cartKey;
  });

  if (existing) {
    if (existing.qty >= product.stock) {
      toast('You cannot add more than the available stock.','amber','⚠️');
      return;
    }
    existing.qty++;
  } else {
    cart.push({
      id:product.id,
      cartKey:cartKey,
      size:size || '',
      name:product.name + (size && product.sizes.length > 1 ? ' (' + size + ')' : ''),
      price:product.price,
      emoji:product.emoji,
      img:productImages[product.id] || product.img || null,
      qty:1
    });
  }

  updateCartBadge();

  pushNotif(
    '🛒',
    'ni-green',
    'Added to Cart',
    product.name + ' added to your cart.',
    function() { sec('cart'); }
  );

  toast(product.name + ' added to cart!','green','🛒');
}

function addCart(pid) {
  var p = products.find(function(x) {
    return x.id === pid;
  });

  if (!p) return;

  var defaultSize = p.sizes.length === 1 ? p.sizes[0] : '';
  addProductToCart(p,defaultSize);
}

/* =====================================================
   CART
   ===================================================== */

function updateCartBadge() {
  var total = cart.reduce(function(sum,item) {
    return sum + item.qty;
  },0);

  setTxt('cart-badge',total);
}

function renderCart() {
  var container = document.getElementById('cart-items');
  var count = document.getElementById('cart-count');

  if (!container) return;

  if (count) {
    count.textContent = cart.length + ' item' + (cart.length !== 1 ? 's' : '');
  }

  if (!cart.length) {
    container.innerHTML =
      '<div class="empty-state">' +
        '<div class="empty-icon">🛒</div>' +
        '<h4>Your cart is empty</h4>' +
        '<p>Browse the <a onclick="sec(\'store\')">School Store</a> to add items.</p>' +
      '</div>';

    updateSummary();
    return;
  }

  container.innerHTML = cart.map(function(item,index) {
    var image = item.img
      ? '<img src="' + item.img + '" alt="" onerror="this.style.display=\'none\'">'
      : item.emoji;

    return '<div class="cart-item">' +
      '<div class="cart-img">' + image + '</div>' +
      '<div class="cart-info">' +
        '<h4>' + item.name + '</h4>' +
        '<div class="cart-unit">&#8369;' + item.price.toFixed(2) + ' each</div>' +
        '<div class="qty-ctrl">' +
          '<button class="qty-btn" onclick="chQty(' + index + ',-1)">&#8722;</button>' +
          '<span class="qty-val">' + item.qty + '</span>' +
          '<button class="qty-btn" onclick="chQty(' + index + ',1)">+</button>' +
        '</div>' +
      '</div>' +
      '<div style="text-align:right">' +
        '<div class="cart-price">&#8369;' + (item.price * item.qty).toFixed(2) + '</div>' +
        '<button class="cart-remove" onclick="rmCart(' + index + ')">&#10005;</button>' +
      '</div>' +
    '</div>';
  }).join('');

  updateSummary();
}

function chQty(index,difference) {
  if (!cart[index]) return;

  var item = cart[index];
  var product = products.find(function(p) {
    return p.id === item.id;
  });

  item.qty += difference;

  if (item.qty <= 0) {
    cart.splice(index,1);
  } else if (product && item.qty > product.stock) {
    item.qty = product.stock;
    toast('Maximum available stock reached.','amber','⚠️');
  }

  updateCartBadge();
  renderCart();
}

function rmCart(index) {
  cart.splice(index,1);
  updateCartBadge();
  renderCart();
}

function updateSummary() {
  var total = cart.reduce(function(sum,item) {
    return sum + item.price * item.qty;
  },0);

  var subtotal = document.getElementById('sum-sub');
  var totalElement = document.getElementById('sum-tot');

  if (subtotal) subtotal.innerHTML = '&#8369;' + total.toFixed(2);
  if (totalElement) totalElement.innerHTML = '&#8369;' + total.toFixed(2);
}

function selPay(element) {
  document.querySelectorAll('.pay-opt').forEach(function(option) {
    option.classList.remove('selected');
  });

  if (element) {
    var option = element.closest('.pay-opt');
    if (option) option.classList.add('selected');
  }
}

function checkout() {
  if (!cart.length) {
    toast('Your cart is empty.','amber','⚠️');
    return;
  }

  if (!curUser) {
    toast('Please log in before checking out.','red','⚠️');
    return;
  }

  var total = cart.reduce(function(sum,item) {
    return sum + item.price * item.qty;
  },0);

  var method = (document.querySelector('input[name="pay"]:checked') || {}).value || 'gcash';

  var reference = 'PLSP-' + Date.now().toString().slice(-8);

  var today = new Date().toLocaleDateString('en-PH',{
    year:'numeric',
    month:'short',
    day:'numeric'
  });

  transactions.push({
    ref:reference,
    items:cart.map(function(item) {
      return Object.assign({},item);
    }),
    total:total,
    method:method,
    date:today,
    student:curUser.id
  });

  cart = [];

  updateCartBadge();
  renderCart();
  updateAdminStats();

  pushNotif(
    '✅',
    'ni-green',
    'Order Placed — ' + reference,
    'Total: ₱' + total.toFixed(2) + ' via ' + method.toUpperCase() + '. Present this at the Cashier\'s Office.',
    function() { sec('profile'); }
  );

  showModal(
    '✅',
    'Order Confirmed',
    'Reference No: ' + reference +
    '\nTotal Amount: ₱' + total.toFixed(2) +
    '\nPayment via: ' + method.toUpperCase() +
    '\n\nPresent your reference number at the Cashier\'s Office to complete the transaction.'
  );
}

/* =====================================================
   DOCUMENT REQUESTS
   ===================================================== */

var docRequests = [
  {
    id:'REQ-001',
    studentId:'24-12345',
    studentName:'Juan dela Cruz',
    type:'COE',
    typeFull:'Certificate of Enrollment',
    purpose:'Scholarship application',
    copies:1,
    date:'Apr 28, 2026',
    status:'ready',
    fileData:null,
    fileName:null
  },
  {
    id:'REQ-002',
    studentId:'24-12345',
    studentName:'Juan dela Cruz',
    type:'TOR',
    typeFull:'Transcript of Records',
    purpose:'Employment',
    copies:1,
    date:'Apr 15, 2026',
    status:'released',
    fileData:null,
    fileName:null
  }
];

var DOC_STATUS = {
  pending:'Pending',
  processing:'Processing',
  ready:'Ready for Pickup',
  released:'Released'
};

var DOC_STATUS_BADGE = {
  pending:'badge-amber',
  processing:'badge-blue',
  ready:'badge-green',
  released:'badge-indigo'
};

var docReqCounter = 3;

function selDoc(type) {
  selectedDoc = type;

  var labels = {
    TOR:'Transcript of Records',
    COE:'Certificate of Enrollment',
    GOOD:'Good Moral Certificate',
    GRAD:'Certification of Graduation'
  };

  var input = document.getElementById('doc-type');
  if (input) input.value = labels[type];

  document.querySelectorAll('.doc-type-card').forEach(function(card) {
    card.classList.remove('selected');
  });

  var selectedCard = document.getElementById('dc-' + type);
  if (selectedCard) selectedCard.classList.add('selected');
}

function submitDoc() {
  var purposeElement = document.getElementById('doc-purpose');
  var copiesElement = document.getElementById('doc-copies');

  var purpose = purposeElement ? purposeElement.value.trim() : '';
  var copies = copiesElement ? copiesElement.value : '1';

  if (!purpose) {
    toast('Please enter the purpose of your request.','amber','⚠️');
    return;
  }

  if (!curUser) {
    toast('Please log in first.','red','⚠️');
    return;
  }

  var labels = {
    TOR:'Transcript of Records',
    COE:'Certificate of Enrollment',
    GOOD:'Good Moral Certificate',
    GRAD:'Certification of Graduation'
  };

  var today = new Date().toLocaleDateString('en-PH',{
    year:'numeric',
    month:'short',
    day:'numeric'
  });

  var reference = 'REQ-' + String(docReqCounter++).padStart(3,'0');

  docRequests.unshift({
    id:reference,
    studentId:curUser.id,
    studentName:curUser.name,
    type:selectedDoc,
    typeFull:labels[selectedDoc],
    purpose:purpose,
    copies:Math.max(1,parseInt(copies,10) || 1),
    date:today,
    status:'pending',
    fileData:null,
    fileName:null
  });

  if (purposeElement) purposeElement.value = '';

  renderMyRequests();
  updateAdminDocBadge();

  toast(labels[selectedDoc] + ' request submitted! Ref: ' + reference,'green','📄');

  pushNotif(
    '📋',
    'ni-amber',
    'Document Request Submitted',
    labels[selectedDoc] + ' — Ref: ' + reference + '. Processing: 3–5 business days.',
    function() { sec('documents'); }
  );
}

function getDocEmoji(type) {
  return {
    TOR:'🎓',
    COE:'📜',
    GOOD:'✅',
    GRAD:'🏅'
  }[type] || '📋';
}

function renderMyRequests() {
  var element = document.getElementById('req-history');
  if (!element) return;

  var mine = docRequests.filter(function(r) {
    return r.studentId === (curUser ? curUser.id : '');
  });

  var badge = document.getElementById('req-count-badge');

  if (badge) {
    badge.textContent = mine.length + ' request' + (mine.length !== 1 ? 's' : '');
  }

  if (!mine.length) {
    element.innerHTML =
      '<div class="empty-state" style="padding:2rem">' +
        '<div class="empty-icon">📋</div>' +
        '<h4>No requests yet</h4>' +
        '<p>Select a document type above and submit your request.</p>' +
      '</div>';
    return;
  }

  element.innerHTML = mine.map(function(r) {
    var badgeClass = DOC_STATUS_BADGE[r.status] || 'badge-gray';
    var statusLabel = DOC_STATUS[r.status] || r.status;

    var download = (r.status === 'ready' || r.status === 'released') && r.fileData
      ? '<button class="req-dl-btn" onclick="downloadDocFile(\'' + r.id + '\')">&#8681; Download</button>'
      : r.status === 'ready'
        ? '<span class="req-pickup-note">&#128197; Visit Registrar</span>'
        : '';

    return '<div class="req-item">' +
      '<div class="req-icon-wrap">' + getDocEmoji(r.type) + '</div>' +
      '<div class="req-info">' +
        '<h4>' + r.typeFull + ' <span class="req-ref">' + r.id + '</span></h4>' +
        '<p>' + r.date + ' &middot; ' + r.purpose + ' &middot; ' + r.copies + ' cop' + (r.copies === 1 ? 'y' : 'ies') + '</p>' +
      '</div>' +
      '<div class="req-act-cell">' +
        '<span class="badge ' + badgeClass + '">' + statusLabel + '</span>' +
        download +
      '</div>' +
    '</div>';
  }).join('');
}

function downloadDocFile(requestId) {
  var request = docRequests.find(function(r) {
    return r.id === requestId;
  });

  if (!request || !request.fileData) {
    toast('File not attached.','amber','⚠️');
    return;
  }

  var link = document.createElement('a');
  link.href = request.fileData;
  link.download = request.fileName || 'document.pdf';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/* =====================================================
   ADMIN DOCUMENT REQUEST MANAGEMENT
   ===================================================== */

function renderAdminDocRequests() {
  var element = document.getElementById('ad-req-body');
  if (!element) return;

  var statusFilter = (document.getElementById('ad-req-filter-status') || {}).value || 'all';
  var typeFilter = (document.getElementById('ad-req-filter-type') || {}).value || 'all';

  var list = docRequests.filter(function(r) {
    return (statusFilter === 'all' || r.status === statusFilter) &&
      (typeFilter === 'all' || r.type === typeFilter);
  });

  updateAdminDocBadge();

  if (!list.length) {
    element.innerHTML =
      '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-muted)">No requests match the selected filters.</td></tr>';
    return;
  }

  element.innerHTML = list.map(function(r) {
    var badgeClass = DOC_STATUS_BADGE[r.status] || 'badge-gray';
    var statusLabel = DOC_STATUS[r.status] || r.status;
    var action = '';

    if (r.status === 'pending') {
      action = '<button class="tbl-btn" onclick="adminUpdateStatus(\'' + r.id + '\',\'processing\')">Mark Processing</button>';
    } else if (r.status === 'processing') {
      action = '<label class="tbl-btn tbl-upload-btn">&#8679; Upload File<input type="file" accept=".pdf,.doc,.docx" style="display:none" onchange="adminUploadDoc(\'' + r.id + '\',this)"></label>';
    } else if (r.status === 'ready') {
      action = '<button class="tbl-btn" onclick="adminUpdateStatus(\'' + r.id + '\',\'released\')">Mark Released</button>';
    } else {
      action = '<span style="color:var(--text-muted);font-size:.8rem">Done</span>';
    }

    return '<tr>' +
      '<td><strong>' + r.id + '</strong></td>' +
      '<td>' + r.studentId + '<br><span style="font-size:.74rem;color:var(--text-muted)">' + r.studentName + '</span></td>' +
      '<td>' + r.typeFull + '</td>' +
      '<td>' + r.purpose + '</td>' +
      '<td>' + r.date + '</td>' +
      '<td><span class="badge ' + badgeClass + '">' + statusLabel + '</span></td>' +
      '<td>' + action + '</td>' +
    '</tr>';
  }).join('');
}

function adminUpdateStatus(requestId,newStatus) {
  var request = docRequests.find(function(r) {
    return r.id === requestId;
  });

  if (!request) return;

  request.status = newStatus;

  renderAdminDocRequests();
  updateAdminDocBadge();
  renderMyRequests();

  if (newStatus === 'ready') {
    pushNotif(
      '✅',
      'ni-green',
      'Document Ready for Pickup',
      request.typeFull + ' (' + request.id + ') is now ready. Visit the Registrar\'s Office.',
      function() { sec('documents'); }
    );

    toast('Student notified — document ready!','green','✅');
  } else {
    toast('Status updated to: ' + DOC_STATUS[newStatus],'green','✓');
  }
}

function adminUploadDoc(requestId,input) {
  if (!input.files || !input.files[0]) return;

  var request = docRequests.find(function(r) {
    return r.id === requestId;
  });

  if (!request) return;

  var file = input.files[0];

  if (file.size > 10 * 1024 * 1024) {
    toast('File is too large. Maximum file size is 10 MB.','amber','⚠️');
    input.value = '';
    return;
  }

  var reader = new FileReader();

  reader.onload = function(e) {
    request.fileData = e.target.result;
    request.fileName = file.name;
    request.status = 'ready';

    renderAdminDocRequests();
    renderMyRequests();
    updateAdminDocBadge();

    pushNotif(
      '✅',
      'ni-green',
      'Document Ready for Pickup',
      request.typeFull + ' (' + request.id + ') uploaded and ready for pickup.',
      function() { sec('documents'); }
    );

    toast(request.typeFull + ' uploaded and marked Ready!','green','📤');
  };

  reader.readAsDataURL(file);
}

function updateAdminDocBadge() {
  var pending = docRequests.filter(function(r) {
    return r.status === 'pending' || r.status === 'processing';
  }).length;

  var badge = document.getElementById('ad-req-badge');

  if (badge) {
    badge.textContent = pending > 0 ? pending + ' Pending' : 'All Clear';
    badge.className = 'badge ' + (pending > 0 ? 'badge-amber' : 'badge-green');
  }

  var sidebarBadge = document.getElementById('ad-req-sb-badge');

  if (sidebarBadge) {
    sidebarBadge.textContent = pending || '';
    sidebarBadge.style.display = pending > 0 ? 'inline-flex' : 'none';
  }
}

/* =====================================================
   STUDENT DOCUMENT TABS
   ===================================================== */

function docTab(tab) {
  document.querySelectorAll('.doc-tab').forEach(function(btn) {
    btn.classList.toggle('active',btn.dataset.dtab === tab);
  });

  var requests = document.getElementById('dpanel-requests');
  var modulePanel = document.getElementById('dpanel-modules');

  if (requests) requests.style.display = tab === 'requests' ? 'block' : 'none';
  if (modulePanel) modulePanel.style.display = tab === 'modules' ? 'block' : 'none';

  if (tab === 'requests') renderMyRequests();

  if (tab === 'modules') {
    syncModSemToGlobal();
    renderSubjectFolders();
  }
}

/* =====================================================
   MODULE DATA
   ===================================================== */

var modules = [
  {id:'MOD-001',title:'Data Structures — Week 1-4 Notes',subject:'IT 301',sem:'1st-2526',type:'PDF',desc:'Covers arrays, linked lists, stacks, and queues.',uploader:'Prof. Reyes',date:'May 1, 2026',fileData:null,fileName:'IT301_W1-4.pdf',size:'2.4 MB'},
  {id:'MOD-002',title:'Web Development Fundamentals',subject:'IT 302',sem:'1st-2526',type:'Handout',desc:'HTML, CSS, and JavaScript basics.',uploader:'Prof. Santos',date:'Apr 28, 2026',fileData:null,fileName:'IT302_WebFundamentals.pdf',size:'3.1 MB'},
  {id:'MOD-003',title:'SQL and Database Design',subject:'IT 303',sem:'1st-2526',type:'PDF',desc:'ER diagrams, normalization, and SQL queries.',uploader:'Prof. Garcia',date:'Apr 25, 2026',fileData:null,fileName:'IT303_SQL.pdf',size:'1.8 MB'},
  {id:'MOD-004',title:'Midterm Review — Discrete Math',subject:'MATH 201',sem:'1st-2526',type:'Worksheet',desc:'Practice problems for midterm examination.',uploader:'Prof. Cruz',date:'Apr 20, 2026',fileData:null,fileName:'MATH201_Review.pdf',size:'890 KB'},
  {id:'MOD-005',title:'OOP Concepts and Design Patterns',subject:'IT 201',sem:'2nd-2425',type:'PDF',desc:'Object-oriented principles and common design patterns.',uploader:'Prof. Dela Cruz',date:'Jan 15, 2025',fileData:null,fileName:'IT201_OOP.pdf',size:'1.2 MB'},
  {id:'MOD-006',title:'Computer Networks — OSI Model',subject:'IT 202',sem:'2nd-2425',type:'Handout',desc:'Layers of the OSI model explained with examples.',uploader:'Prof. Bautista',date:'Jan 10, 2025',fileData:null,fileName:'IT202_OSI.pdf',size:'960 KB'},
  {id:'MOD-007',title:'Introduction to Computing Worksheet',subject:'IT 101',sem:'1st-2425',type:'Worksheet',desc:'First-semester worksheet for IT 101 students.',uploader:'Prof. Aquino',date:'Aug 20, 2024',fileData:null,fileName:'IT101_WS1.pdf',size:'540 KB'}
];

var modCounter = 8;
var currentModSem = '1st-2526';

function syncModSemToGlobal() {
  var semester = currentSem || '1st-2526';
  currentModSem = semester;

  document.querySelectorAll('.mod-sem-btn').forEach(function(btn) {
    btn.classList.toggle('active',btn.dataset.sem === semester);
  });

  var selector = document.getElementById('sem-selector');
  if (selector) selector.value = semester;
}

function switchModSem(button,semester) {
  currentModSem = semester;
  currentSem = semester;

  document.querySelectorAll('.mod-sem-btn').forEach(function(btn) {
    btn.classList.toggle('active',btn.dataset.sem === semester);
  });

  var selector = document.getElementById('sem-selector');
  if (selector) selector.value = semester;

  closeModFolder();
  renderSubjectFolders();

  toast('Switched to ' + (SEMESTERS[semester] ? SEMESTERS[semester].label : semester),'green','📅');
}

function renderSubjectFolders() {
  var grid = document.getElementById('subject-folders');
  if (!grid) return;

  var semester = currentModSem;
  var subjectCounts = {};

  modules.forEach(function(m) {
    if (m.sem !== semester) return;
    subjectCounts[m.subject] = (subjectCounts[m.subject] || 0) + 1;
  });

  var schedule = SEMESTERS[semester] ? SEMESTERS[semester].schedule : [];

  schedule.forEach(function(s) {
    if (!subjectCounts[s.code]) subjectCounts[s.code] = 0;
  });

  var subjects = Object.keys(subjectCounts);

  if (!subjects.length) {
    grid.innerHTML =
      '<div class="empty-state" style="grid-column:1/-1;padding:3rem">' +
        '<div class="empty-icon">📂</div>' +
        '<h4>No subjects this semester</h4>' +
        '<p>No schedule or modules found for this semester.</p>' +
      '</div>';
    return;
  }

  var instructors = {};

  schedule.forEach(function(s) {
    instructors[s.code] = s.instructor;
  });

  grid.innerHTML = subjects.map(function(subject) {
    var count = subjectCounts[subject];
    var instructor = instructors[subject] || '';

    var hasNew = modules.some(function(m) {
      return m.sem === semester && m.subject === subject && !m.seen;
    });

    return '<div class="subject-folder-card" onclick="openModFolder(\'' + subject + '\')">' +
      '<div class="sfc-icon">📁</div>' +
      '<div class="sfc-body">' +
        '<h4>' + subject + (hasNew ? ' <span class="sfc-new-dot"></span>' : '') + '</h4>' +
        (instructor ? '<p>' + instructor + '</p>' : '') +
      '</div>' +
      '<div class="sfc-count">' +
        '<span class="sfc-num">' + count + '</span>' +
        '<span class="sfc-lbl">' + (count === 1 ? 'file' : 'files') + '</span>' +
      '</div>' +
    '</div>';
  }).join('');
}

function openModFolder(subject) {
  var semester = currentModSem;

  var folderModules = modules.filter(function(m) {
    return m.sem === semester && m.subject === subject;
  });

  var schedule = SEMESTERS[semester] ? SEMESTERS[semester].schedule : [];

  var scheduleEntry = schedule.find(function(s) {
    return s.code === subject;
  });

  folderModules.forEach(function(m) {
    m.seen = true;
  });

  setTxt('open-folder-title',subject);

  setTxt(
    'open-folder-meta',
    scheduleEntry
      ? scheduleEntry.instructor + ' · ' + scheduleEntry.day + ' ' + scheduleEntry.time + ' · ' + scheduleEntry.room
      : ''
  );

  var grid = document.getElementById('mod-list-grid');
  if (!grid) return;

  if (!folderModules.length) {
    grid.innerHTML =
      '<div class="empty-state" style="padding:2.5rem;grid-column:1/-1">' +
        '<div class="empty-icon">📭</div>' +
        '<h4>No modules yet</h4>' +
        '<p>Your teacher has not uploaded materials for this subject yet.</p>' +
      '</div>';
  } else {
    grid.innerHTML = folderModules.map(buildModCard).join('');
  }

  document.getElementById('mod-folders-view').style.display = 'none';
  document.getElementById('mod-list-view').style.display = 'block';

  renderSubjectFolders();
}

function closeModFolder() {
  var folders = document.getElementById('mod-folders-view');
  var list = document.getElementById('mod-list-view');

  if (folders) folders.style.display = 'block';
  if (list) list.style.display = 'none';
}

function buildModCard(m) {
  var colors = {
    PDF:'#e3f2fd:#1565c0',
    Handout:'#f3e5f5:#6a1b9a',
    Worksheet:'#fff8e1:#e65100',
    Review:'#e8f5e9:#1b5e20',
    Assignment:'#fce4ec:#880e4f'
  };

  var pair = (colors[m.type] || '#f0f0ee:#555').split(':');

  var downloadButton = m.fileData
    ? '<button class="mod-dl-btn" onclick="event.stopPropagation();downloadModule(\'' + m.id + '\')">&#8681; Download</button>'
    : '<button class="mod-dl-btn mod-dl-demo" onclick="event.stopPropagation();toast(\'Demo file — admin must upload a real file.\',\'amber\',\'ℹ️\')">&#8681; Download</button>';

  return '<div class="module-card">' +
    '<div class="mod-header">' +
      '<span class="mod-type-badge" style="background:' + pair[0] + ';color:' + pair[1] + '">' + m.type + '</span>' +
      '<span class="mod-size">' + m.size + '</span>' +
    '</div>' +
    '<div class="mod-icon">📄</div>' +
    '<h4 class="mod-title">' + m.title + '</h4>' +
    '<p class="mod-desc">' + m.desc + '</p>' +
    '<div class="mod-meta">' +
      '<span class="mod-subject">' + m.subject + '</span>' +
      '<span class="mod-uploader">by ' + m.uploader + '</span>' +
    '</div>' +
    '<div class="mod-footer">' +
      '<span class="mod-date">' + m.date + '</span>' +
      downloadButton +
    '</div>' +
  '</div>';
}

function downloadModule(moduleId) {
  var module = modules.find(function(m) {
    return m.id === moduleId;
  });

  if (!module || !module.fileData) return;

  var link = document.createElement('a');
  link.href = module.fileData;
  link.download = module.fileName || 'module.pdf';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  toast('Downloading ' + module.fileName,'green','⬇️');
}

/* =====================================================
   ADMIN MODULE UPLOAD
   ===================================================== */

function handleModFileSelect(input) {
  if (!input.files || !input.files[0]) return;

  var file = input.files[0];
  var label = document.getElementById('fdz-text');

  if (label) {
    label.textContent = '✓ ' + file.name;
    label.style.color = 'var(--g700)';
    label.style.fontWeight = '600';
  }
}

function handleModFileDrop(event) {
  var file = event.dataTransfer.files[0];
  if (!file) return;

  var input = document.getElementById('mod-file');
  if (!input) return;

  var transfer = new DataTransfer();
  transfer.items.add(file);
  input.files = transfer.files;

  handleModFileSelect(input);
}

function adminUploadModule() {
  var titleElement = document.getElementById('mod-title');
  var subjectElement = document.getElementById('mod-subject');
  var semesterElement = document.getElementById('mod-sem');
  var typeElement = document.getElementById('mod-type');
  var descElement = document.getElementById('mod-desc');
  var fileInput = document.getElementById('mod-file');

  var title = titleElement ? titleElement.value.trim() : '';
  var subject = subjectElement ? subjectElement.value.trim() : '';
  var semester = semesterElement ? semesterElement.value : '1st-2526';
  var type = typeElement ? typeElement.value : 'PDF';
  var description = descElement ? descElement.value.trim() : '';

  if (!title || !subject || !description) {
    toast('Please fill in Title, Subject, and Description.','amber','⚠️');
    return;
  }

  var file = fileInput && fileInput.files ? fileInput.files[0] : null;

  if (file && file.size > 10 * 1024 * 1024) {
    toast('File is too large. Maximum file size is 10 MB.','amber','⚠️');
    return;
  }

  var today = new Date().toLocaleDateString('en-PH',{
    year:'numeric',
    month:'short',
    day:'numeric'
  });

  var newModule = {
    id:'MOD-' + String(modCounter++).padStart(3,'0'),
    title:title,
    subject:subject.toUpperCase(),
    sem:semester,
    type:type,
    desc:description,
    uploader:'Administrator',
    date:today,
    fileData:null,
    fileName:file ? file.name : 'module.pdf',
    size:file ? formatFileSize(file.size) : '—',
    seen:false
  };

  function finishUpload() {
    modules.unshift(newModule);

    renderAdminModules();
    updateAdminModSubjFilter();

    if (titleElement) titleElement.value = '';
    if (subjectElement) subjectElement.value = '';
    if (descElement) descElement.value = '';
    if (fileInput) fileInput.value = '';

    var dropText = document.getElementById('fdz-text');

    if (dropText) {
      dropText.textContent = 'Click or drag a file here to upload';
      dropText.style.color = '';
      dropText.style.fontWeight = '';
    }

    pushNotif(
      '📂',
      'ni-blue',
      'New Module Uploaded',
      '"' + title + '" uploaded for ' + subject + '.',
      function() { docTab('modules'); }
    );

    toast('"' + title + '" uploaded successfully!','green','📤');
  }

  if (file) {
    var reader = new FileReader();

    reader.onload = function(event) {
      newModule.fileData = event.target.result;
      finishUpload();
    };

    reader.onerror = function() {
      toast('Could not read the selected file.','red','⚠️');
    };

    reader.readAsDataURL(file);
  } else {
    finishUpload();
  }
}

function renderAdminModules() {
  var element = document.getElementById('ad-modules-list');
  if (!element) return;

  var semesterFilter = (document.getElementById('ad-mod-filter-sem') || {}).value || 'all';
  var subjectFilter = (document.getElementById('ad-mod-filter-subj') || {}).value || 'all';

  var list = modules.filter(function(m) {
    return (semesterFilter === 'all' || m.sem === semesterFilter) &&
      (subjectFilter === 'all' || m.subject === subjectFilter);
  });

  setTxt('ad-mod-count',list.length + ' module' + (list.length !== 1 ? 's' : ''));

  if (!list.length) {
    element.innerHTML =
      '<div class="empty-state" style="padding:2rem">' +
        '<div class="empty-icon">📂</div>' +
        '<h4>No modules</h4>' +
        '<p>Upload your first module using the form above.</p>' +
      '</div>';
    return;
  }

  element.innerHTML = list.map(function(m) {
    var semesterLabel = SEMESTERS[m.sem] ? SEMESTERS[m.sem].label : m.sem;

    return '<div class="admin-mod-row">' +
      '<div class="admin-mod-icon">📄</div>' +
      '<div class="admin-mod-info">' +
        '<h4>' + m.title + '</h4>' +
        '<p>' + m.subject + ' &middot; ' + semesterLabel + ' &middot; ' + m.type + ' &middot; ' + m.size + '</p>' +
        '<span style="font-size:.73rem;color:var(--text-muted)">' +
          'by ' + m.uploader + ' &middot; ' + m.date +
          (m.fileData ? ' &middot; <span style="color:var(--g700);font-weight:600">&#10003; File attached</span>' : ' &middot; No file') +
        '</span>' +
      '</div>' +
      '<div class="admin-mod-actions">' +
        '<button class="tbl-btn tbl-btn-danger" onclick="adminDeleteModule(\'' + m.id + '\')">Delete</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

function adminDeleteModule(moduleId) {
  var index = modules.findIndex(function(m) {
    return m.id === moduleId;
  });

  if (index === -1) return;

  var name = modules[index].title;
  modules.splice(index,1);

  renderAdminModules();
  updateAdminModSubjFilter();

  toast('"' + name + '" deleted.','default','🗑️');
}

function updateAdminModSubjFilter() {
  var select = document.getElementById('ad-mod-filter-subj');
  if (!select) return;

  var current = select.value;
  var subjects = [];

  modules.forEach(function(m) {
    if (subjects.indexOf(m.subject) === -1) {
      subjects.push(m.subject);
    }
  });

  select.innerHTML =
    '<option value="all">All Subjects</option>' +
    subjects.sort().map(function(subject) {
      return '<option value="' + subject + '">' + subject + '</option>';
    }).join('');

  if (subjects.indexOf(current) !== -1) {
    select.value = current;
  }
}

function formatFileSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return bytes + 'B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(0) + 'KB';
  return (bytes / 1048576).toFixed(1) + 'MB';
}

/* =====================================================
   PROFILE
   ===================================================== */

function renderProfile() {
  if (!curUser) return;

  var initials = curUser.name.split(' ').map(function(w) {
    return w[0];
  }).join('').substring(0,2).toUpperCase();

  setTxt('prof-av',initials);
  setTxt('prof-name',curUser.name);
  setTxt('prof-course-year',(curUser.course || '') + ' · ' + (curUser.year || ''));
  setTxt('prof-id-badge',curUser.id);
  setTxt('pi-id',curUser.id);
  setTxt('pi-name',curUser.name);
  setTxt('pi-course',curUser.course);
  setTxt('pi-year',curUser.year);
  setTxt('pi-sec',curUser.sec || 'A');

  var transactionElement = document.getElementById('tx-history');
  if (!transactionElement) return;

  var myTransactions = transactions.filter(function(t) {
    return t.student === curUser.id;
  });

  if (!myTransactions.length) {
    transactionElement.innerHTML =
      '<div class="empty-state" style="padding:2rem">' +
        '<div class="empty-icon">💳</div>' +
        '<p>No transactions recorded yet.</p>' +
      '</div>';
    return;
  }

  transactionElement.innerHTML = myTransactions.slice().reverse().map(function(t) {
    return '<div class="tx-item">' +
      '<div class="tx-icon">💳</div>' +
      '<div class="tx-info">' +
        '<h4>' + t.ref + '</h4>' +
        '<p>' + t.date + ' · ' + t.items.length + ' item(s) · ' + t.method.toUpperCase() + '</p>' +
      '</div>' +
      '<div class="tx-amount">&#8369;' + t.total.toFixed(2) + '</div>' +
    '</div>';
  }).join('');
}

function openEditProfile() {
  if (!curUser) {
    toast('Please sign in first.','red','⚠️');
    return;
  }

  document.getElementById('ep-name').value = curUser.name || '';
  document.getElementById('ep-course').value = curUser.course || 'BS Information Technology';
  document.getElementById('ep-year').value = curUser.year || '1st Year';
  document.getElementById('ep-sec').value = curUser.sec || 'A';
  document.getElementById('ep-id').value = curUser.id || '';

  var modal = document.getElementById('edit-profile-backdrop');

  modal.style.display = 'flex';
  modal.classList.add('show');
}

function closeEditProfile() {
  var modal = document.getElementById('edit-profile-backdrop');
  if (!modal) return;

  modal.classList.remove('show');
  modal.style.display = 'none';
}

async function saveEditProfile() {
  if (!curUser) return;

  var name = document.getElementById('ep-name').value.trim();
  var course = document.getElementById('ep-course').value;
  var year = document.getElementById('ep-year').value;
  var section = document.getElementById('ep-sec').value.trim().toUpperCase() || 'A';

  if (name.length < 2) {
    toast('Please enter a valid full name.','red','⚠️');
    return;
  }

  var button = document.getElementById('ep-save');

  if (button) {
    button.disabled = true;
    button.textContent = 'Saving...';
  }

  try {
    var data = await apiRequest('update_profile',{
      name:name,
      course:course,
      year_level:year,
      section:section
    });

    if (!data.user) {
      throw new Error('The server did not return the updated profile.');
    }

    curUser = Object.assign({},curUser,data.user);

    /* Normalize returned profile field names */
    curUser.id = curUser.id || curUser.student_id;
    curUser.year = curUser.year || curUser.year_level || year;
    curUser.sec = curUser.sec || curUser.section || section;

    try {
      localStorage.setItem('plsp_demo_user',JSON.stringify(curUser));
    } catch (e) {
      console.warn('Profile cache could not be saved.',e);
    }

    var existing = users.find(function(u) {
      return u.id === curUser.id;
    });

    if (existing) Object.assign(existing,curUser);

    renderProfile();
    loadUI();
    closeEditProfile();

    toast('Profile updated successfully.','green','✓');

  } catch (error) {
    toast(error.message || 'Could not save profile.','red','⚠️');
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = 'Save Changes';
    }
  }
}

/* =====================================================
   DASHBOARD
   ===================================================== */

function updateDashStats() {
  var sem = SEMESTERS[currentSem];
  if (!sem) return;

  setTxt('stat-enrolled',sem.enrolled);
  setTxt('stat-gwa',sem.gwa);

  setTxt(
    'stat-cart',
    cart.reduce(function(sum,item) {
      return sum + item.qty;
    },0)
  );
}

/* =====================================================
   ADMIN DASHBOARD
   ===================================================== */

function updateAdminStats() {
  setTxt('ad-stu-count',users.length);
  setTxt('ad-tx-count',transactions.length);

  var rows = document.getElementById('ad-stu-rows');
  if (!rows) return;

  rows.innerHTML = users.length
    ? users.map(function(user) {
        return '<tr>' +
          '<td>' + user.id + '</td>' +
          '<td>' + user.name + '</td>' +
          '<td>' + user.course + '</td>' +
          '<td>' + user.year + '</td>' +
          '<td><span class="badge badge-green">Active</span></td>' +
        '</tr>';
      }).join('')
    : '<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-muted)">No students registered yet.</td></tr>';
}

function renderAdminProds() {
  var element = document.getElementById('ad-prod-rows');
  if (!element) return;

  element.innerHTML = products.map(function(p) {
    return '<tr>' +
      '<td>' + p.emoji + ' ' + p.name + '</td>' +
      '<td><span class="badge badge-gray">' + p.cat + '</span></td>' +
      '<td>&#8369;' + p.price.toFixed(2) + '</td>' +
      '<td>' + p.stock + '</td>' +
      '<td><button class="tbl-btn" onclick="toast(\'Product editing is not connected yet.\',\'amber\',\'ℹ️\')">Edit</button></td>' +
    '</tr>';
  }).join('');
}

/* =====================================================
   SIDEBAR
   ===================================================== */

function toggleSb() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sb-overlay').classList.toggle('show');
}

function closeSb() {
  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('sb-overlay');

  if (sidebar) sidebar.classList.remove('open');
  if (overlay) overlay.classList.remove('show');
}

function toggleAdminSb() {
  document.getElementById('admin-sidebar').classList.toggle('open');
  document.getElementById('admin-sb-overlay').classList.toggle('show');
}

function closeAdminSb() {
  var sidebar = document.getElementById('admin-sidebar');
  var overlay = document.getElementById('admin-sb-overlay');

  if (sidebar) sidebar.classList.remove('open');
  if (overlay) overlay.classList.remove('show');
}

/* =====================================================
   GATE IMAGE
   ===================================================== */

function triggerGateUpload() {
  var input = document.getElementById('gate-upload');
  if (input) input.click();
}

function onGateUpload(input) {
  if (!input.files || !input.files[0]) return;

  var reader = new FileReader();

  reader.onload = function(e) {
    var background = document.querySelector('.auth-bg-img');
    if (background) background.src = e.target.result;

    toast('Background image updated!','green','🖼️');
  };

  reader.readAsDataURL(input.files[0]);
}

/* =====================================================
   NOTIFICATION SYSTEM
   ===================================================== */

var notifications = [
  {
    id:1,read:false,icon:'📢',color:'ni-red',
    title:'2nd Semester Enrollment Open',
    msg:'Enrollment is open until June 15, 2026. Proceed to the Registrar\'s Office with your clearance slip.',
    time:'Just now',
    action:function() { sec('dashboard'); }
  },
  {
    id:2,read:false,icon:'✅',color:'ni-green',
    title:'Document Request Approved',
    msg:'Your Certificate of Enrollment has been approved and is ready for pickup at the Registrar\'s Office.',
    time:'2 hours ago',
    action:function() { sec('documents'); }
  },
  {
    id:3,read:false,icon:'📅',color:'ni-blue',
    title:'Final Exam Schedule Released',
    msg:'Your final examination schedule has been posted. Visit Academic Records to check room assignments.',
    time:'Yesterday',
    action:function() { sec('academic'); }
  },
  {
    id:4,read:false,icon:'🛍️',color:'ni-gold',
    title:'PE Uniform Back in Stock',
    msg:'PLSP PE Uniform Set is now available again in the School Store. Order while stocks last.',
    time:'2 days ago',
    action:function() { sec('store'); }
  },
  {
    id:5,read:true,icon:'📋',color:'ni-amber',
    title:'Clearance Deadline Reminder',
    msg:'Submit your clearance requirements before the end of the examination period to avoid delays.',
    time:'3 days ago',
    action:function() { sec('dashboard'); }
  }
];

function getUnreadCount() {
  return notifications.filter(function(n) {
    return !n.read;
  }).length;
}

function renderNotifBadge() {
  var count = getUnreadCount();
  var dot = document.getElementById('notif-dot');
  var bell = document.getElementById('notif-bell');

  if (!bell) return;

  var old = bell.querySelector('.notif-count');
  if (old) old.remove();

  if (dot) dot.style.display = count > 0 ? 'block' : 'none';

  if (count > 0) {
    var badge = document.createElement('span');
    badge.className = 'notif-count';
    badge.textContent = count > 9 ? '9+' : count;
    bell.appendChild(badge);
  }
}

function renderNotifList() {
  var list = document.getElementById('notif-list');
  if (!list) return;

  if (!notifications.length) {
    list.innerHTML =
      '<div class="notif-empty">' +
        '<div class="ne-icon">🔔</div>' +
        '<p>You\'re all caught up!<br>No new notifications.</p>' +
      '</div>';
    return;
  }

  list.innerHTML = notifications.map(function(n) {
    return '<div class="notif-item ' + (n.read ? '' : 'unread') + '" onclick="readNotif(' + n.id + ')">' +
      '<div class="notif-icon-wrap ' + n.color + '">' + n.icon + '</div>' +
      '<div class="notif-content">' +
        '<h4>' + n.title + '</h4>' +
        '<p>' + n.msg + '</p>' +
        '<span class="notif-time">' + n.time + '</span>' +
      '</div>' +
      (!n.read ? '<span class="notif-unread-dot"></span>' : '') +
    '</div>';
  }).join('');
}

function toggleNotif() {
  var panel = document.getElementById('notif-panel');
  if (!panel) return;

  var isOpen = panel.classList.contains('open');

  closeNotif();

  if (!isOpen) {
    panel.classList.add('open');
    renderNotifList();

    setTimeout(function() {
      document.addEventListener('click',outsideNotifClick);
    },10);
  }
}

function closeNotif() {
  var panel = document.getElementById('notif-panel');
  if (panel) panel.classList.remove('open');

  document.removeEventListener('click',outsideNotifClick);
}

function outsideNotifClick(event) {
  var wrapper = document.getElementById('notif-wrap');

  if (wrapper && !wrapper.contains(event.target)) {
    closeNotif();
  }
}

function readNotif(id) {
  var notification = notifications.find(function(n) {
    return n.id === id;
  });

  if (!notification) return;

  notification.read = true;

  renderNotifList();
  renderNotifBadge();
  closeNotif();

  if (notification.action) notification.action();
}

function clearAllNotifs() {
  notifications.forEach(function(n) {
    n.read = true;
  });

  renderNotifList();
  renderNotifBadge();

  toast('All notifications marked as read.','green','✓');
}

function pushNotif(icon,color,title,msg,action) {
  notifications.unshift({
    id:Date.now(),
    read:false,
    icon:icon,
    color:color,
    title:title,
    msg:msg,
    time:'Just now',
    action:action || null
  });

  renderNotifBadge();
}

/* =====================================================
   KEYBOARD EVENTS
   ===================================================== */

document.addEventListener('keydown',function(event) {
  if (event.key === 'Escape') {
    closeProductModal();
    closeNotif();
    return;
  }

  if (event.key !== 'Enter') return;

  var active = document.querySelector('.screen.show');
  if (!active) return;

  if (active.id === 'pg-login') {
    var loginForm = document.getElementById('form-login');
    var adminForm = document.getElementById('form-admin');

    if (loginForm && !loginForm.classList.contains('hidden')) {
      doLogin();
    }

    if (adminForm && !adminForm.classList.contains('hidden')) {
      doAdminLogin();
    }
  }
});

/* =====================================================
   INITIALIZATION
   ===================================================== */

document.addEventListener('DOMContentLoaded',function() {
  renderStore('all');
  renderAcademic();
  renderNotifBadge();
  updateCartBadge();
  updateAdminDocBadge();
  updateAdminModSubjFilter();
});
