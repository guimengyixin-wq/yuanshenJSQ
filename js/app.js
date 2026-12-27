(function(){
  "use strict";
  var DATA = window.__APPDATA;
  var PORTRAITS = window.__PORTRAITS;
  var MATS = window.__MATDATA;
  var MI = MATS.mi;      /* 材料 id -> [名称, 图标, 类别 g/s/d/b/w/t, 稀有度] */
  var CM = MATS.cm;      /* 角色名 -> [元素晶石, 地区特产, 怪物掉落, 首领材料] */
  var TM = MATS.tm || {};/* 角色名 -> [哲学天赋书, 怪物掉落, 周本材料, 智识之冕] */
  var WM = MATS.wm || {};/* 武器名 -> [突破素材, 掉落序列A, 掉落序列B, 素材量, A量, B量, 星级] */
  var QCB = MATS.qcb || [6, 168, 36, 46];    /* 突破材料 1→90 总需求 */
  var QCT = MATS.qct || [114, 93, 18, 3];    /* 天赋材料三技能 1→10 总需求 */
  var ICON = function(ic){ return 'https://enka.network/ui/' + ic + '.png'; };
  var FALL = function(ic){ return 'https://gi.yatta.moe/assets/UI/' + ic + '.png'; };
  var PORTRAIT = function(ic){ return 'https://enka.network/ui/UI_Gacha_AvatarImg_' + String(ic || '').replace('UI_AvatarIcon_', '') + '.png'; };
  var PORTRAIT_FALL = function(ic){ return 'https://gi.yatta.moe/assets/UI/UI_Gacha_AvatarImg_' + String(ic || '').replace('UI_AvatarIcon_', '') + '.png'; };

  var SLOTS = [
    {k:'flower', n:'生之花', idx:'4', fix:true},
    {k:'plume',  n:'死之羽', idx:'2', fix:true},
    {k:'sands',  n:'时之沙', idx:'5'},
    {k:'goblet', n:'空之杯', idx:'1'},
    {k:'circlet',n:'理之冠', idx:'3'}
  ];
  var MAIN = {
    flower: [{k:'hp_f', n:'生命值', v:4780, u:''}],
    plume:  [{k:'atk_f', n:'攻击力', v:311, u:''}],
    sands:  [{k:'atkp',n:'攻击力',v:46.6,u:'%'},{k:'defp',n:'防御力',v:58.3,u:'%'},{k:'hpp',n:'生命值',v:46.6,u:'%'},{k:'em',n:'元素精通',v:187,u:''},{k:'er',n:'元素充能效率',v:51.8,u:'%'}],
    goblet: [{k:'atkp',n:'攻击力',v:46.6,u:'%'},{k:'defp',n:'防御力',v:58.3,u:'%'},{k:'hpp',n:'生命值',v:46.6,u:'%'},{k:'em',n:'元素精通',v:187,u:''},{k:'edmg',n:'元素伤害加成',v:46.6,u:'%'},{k:'pdmg',n:'物理伤害加成',v:58.3,u:'%'}],
    circlet:[{k:'atkp',n:'攻击力',v:46.6,u:'%'},{k:'defp',n:'防御力',v:58.3,u:'%'},{k:'hpp',n:'生命值',v:46.6,u:'%'},{k:'em',n:'元素精通',v:187,u:''},{k:'cr',n:'暴击率',v:31.1,u:'%'},{k:'cd',n:'暴击伤害',v:62.2,u:'%'},{k:'heal',n:'治疗加成',v:35.9,u:'%'}]
  };
  /* 副词条：b = 五星圣遗物未强化最大基础值（观测枢 / 米游社口径，每次强化按同档叠加） */
  var SUBS = [
    {k:'atkp', n:'攻击%',  b:5.8, u:'%'},
    {k:'atk',  n:'攻击',   b:19,  u:'' },
    {k:'defp', n:'防御%',  b:7.3, u:'%'},
    {k:'def',  n:'防御',   b:23,  u:'' },
    {k:'hpp',  n:'生命%',  b:5.8, u:'%'},
    {k:'hp',   n:'生命',   b:299, u:'' },
    {k:'em',   n:'精通',   b:23,  u:'' },
    {k:'er',   n:'充能%',  b:6.5, u:'%'},
    {k:'cr',   n:'暴击率', b:3.9, u:'%'},
    {k:'cd',   n:'暴伤',   b:7.8, u:'%'}
  ];
  /* 主词条 -> 需在副词条区隐藏的同名属性（副属性不与主属性重复） */
  var MAIN_SUB = {hp_f:'hp', atk_f:'atk', atkp:'atkp', defp:'defp', hpp:'hpp', em:'em', er:'er', cr:'cr', cd:'cd'};
  var EMAP = {'风':'#4fa88f','冰':'#7ab8cf','火':'#d96f4c','水':'#3fa6db','雷':'#9b7fc6','岩':'#c19638','草':'#7aa83f'};
  var WTYPE = {'WEAPON_SWORD_ONE_HAND':'单手剑','WEAPON_CLAYMORE':'双手剑','WEAPON_POLE':'长柄武器','WEAPON_BOW':'弓','WEAPON_CATALYST':'法器'};
  var WTYPES = ['单手剑','双手剑','法器','弓','长柄武器'];
  var WTYPE_LABEL = {'长柄武器':'长枪'};
  var STAR = function(n){ var s=''; for(var i=0;i<n;i++) s+='★'; return s; };

  var state = { level:90, char:null, weapon:null, set:null, useFour:true, slots:{} };
  function blankSlots(){
    SLOTS.forEach(function(s){
      var subs = {}, tiers = {};
      SUBS.forEach(function(sb){ subs[sb.k] = ''; tiers[sb.k] = 0; });
      state.slots[s.k] = { main: s.fix ? 0 : null, subs: subs, tiers: tiers };
    });
  }
  blankSlots();

  var $ = function(id){ return document.getElementById(id); };
  var num = function(v){ var x = parseFloat(v); return isFinite(x) ? x : 0; };
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function br(s){ return esc(s).replace(/\\n/g,'<br>'); }
  function initial(name){ var t=String(name||'?').trim(); return t.charAt(0)||'?'; }
  function setOf(i){ var m=String(i||'').match(/UI_RelicIcon_(\d+)_/); return m?m[1]:''; }

  window.__imgErr = function(el){
    var f = el.getAttribute('data-fall');
    if(f && el.getAttribute('data-try') !== '1'){ el.setAttribute('data-try','1'); el.src = f; return; }
    var d = document.createElement('span');
    d.className = 'ic-ph ' + (el.getAttribute('data-phcls') || '');
    d.textContent = el.getAttribute('data-ph') || '?';
    if(el.style) d.style.cssText = el.style.cssText;
    if(el.parentNode) el.parentNode.replaceChild(d, el);
  };

  /* ===== 等级换算 ===== */
  function atkFactor(lv, star){
    if(lv === 90) return 1;
    if(star >= 5) return lv === 95 ? 1.112 : 1.224;
    return lv === 95 ? 1.125 : 1.25;
  }
  function defFactor(lv){
    if(lv === 90) return 1;
    return lv === 95 ? 1.035 : 1.07;
  }
  function baseAtk(c, lv){ return c ? Math.round(c.a9 * atkFactor(lv, c.r)) : 0; }
  function baseDef(c, lv){ return c ? Math.round(c.d9 * defFactor(lv)) : 0; }

  /* ===== 文本解析：副词条 / 套装效果 ===== */
  function parseWeaponSub(w){
    var r = {atkp:0,defp:0,hpp:0,em:0,cr:0,cd:0,er:0};
    if(!w || !w.sk || !w.sv) return r;
    var m = String(w.sv).match(/([\d.]+)/);
    if(!m) return r;
    var v = parseFloat(m[1]); var k = String(w.sk);
    if(k.indexOf('攻击力') >= 0) r.atkp += v;
    else if(k.indexOf('防御力') >= 0) r.defp += v;
    else if(k.indexOf('生命值') >= 0) r.hpp += v;
    else if(k.indexOf('元素精通') >= 0) r.em += v;
    else if(k.indexOf('暴击率') >= 0) r.cr += v;
    else if(k.indexOf('暴击伤害') >= 0) r.cd += v;
    else if(k.indexOf('元素充能效率') >= 0) r.er += v;
    return r;
  }
  function parseSetText(txt){
    var r = {atkp:0,atk:0,defp:0,def:0,hpp:0,hp:0,em:0,cr:0,cd:0,er:0};
    if(!txt) return r;
    function g(re){ var m = txt.match(re); return m ? parseFloat(m[1]) : 0; }
    r.atkp += g(/攻击力(?:提高|提升|增加)\s*([\d.]+)\s*%/);
    r.atk  += g(/攻击力(?:提高|提升|增加)\s*([\d.]+)\s*点/);
    r.defp += g(/防御力(?:提高|提升|增加)\s*([\d.]+)\s*%/);
    r.def  += g(/防御力(?:提高|提升|增加)\s*([\d.]+)\s*点/);
    r.hpp  += g(/生命值(?:提高|提升|增加)\s*([\d.]+)\s*%/);
    r.hp   += g(/生命值上限(?:提高|提升|增加)\s*([\d.]+)\s*点/);
    r.em   += g(/元素精通(?:提高|提升|增加)\s*([\d.]+)\s*点/);
    r.cr   += g(/暴击率(?:提高|提升)\s*([\d.]+)\s*%/);
    r.cd   += g(/暴击伤害(?:提高|提升)\s*([\d.]+)\s*%/);
    r.er   += g(/元素充能效率(?:提高|提升)\s*([\d.]+)\s*%/);
    return r;
  }
  function mergeBonus(){
    var a = {atkp:0,atk:0,defp:0,def:0,hpp:0,hp:0,em:0,cr:0,cd:0,er:0};
    if(!state.set) return a;
    var b2 = parseSetText(state.set.a2);
    var b4 = state.useFour ? parseSetText(state.set.a4) : {atkp:0,atk:0,defp:0,def:0,hpp:0,hp:0,em:0,cr:0,cd:0,er:0};
    for(var k in a){ a[k] = (b2[k]||0) + (b4[k]||0); }
    return a;
  }

  /* ===== 图鉴实时更新：从与原神观测枢同源的公开图鉴接口拉取最新角色 / 武器 / 圣遗物 ===== */
  var SYNC_HOSTS = ['https://gi.yatta.moe/api/v2/CHS/', 'https://api.ambr.top/v2/CHS/'];
  var SYNC_KEY = 'yscalc_catalog_sync_v1';
  var SYNC_TTL = 6 * 3600 * 1000;
  var SYNC_MAX_NEW = 80;
  var ELEM_CN = {Wind:'风', Rock:'岩', Electric:'雷', Grass:'草', Water:'水', Fire:'火', Ice:'冰'};
  var PROP_CN = {FIGHT_PROP_ATTACK_PERCENT:'攻击力', FIGHT_PROP_CRITICAL:'暴击率', FIGHT_PROP_CRITICAL_HURT:'暴击伤害', FIGHT_PROP_ELEMENT_MASTERY:'元素精通', FIGHT_PROP_CHARGE_EFFICIENCY:'元素充能效率', FIGHT_PROP_DEFENSE_PERCENT:'防御力', FIGHT_PROP_HP_PERCENT:'生命值', FIGHT_PROP_PHYSICAL_ADD_HURT:'物理伤害加成'};
  /* 90 级成长曲线系数（用观测枢已收录条目回归校准，可精确复现其满级数值） */
  var K_CHAR = {S4:11.9510, S5:12.8452};
  var K_WEP = {'GROW_CURVE_ATTACK_102':11.2351, 'GROW_CURVE_ATTACK_104':9.4130, 'GROW_CURVE_ATTACK_201':12.0280, 'GROW_CURVE_ATTACK_202':12.9187, 'GROW_CURVE_ATTACK_203':13.7568, 'GROW_CURVE_ATTACK_204':11.0551, 'GROW_CURVE_ATTACK_301':13.2357, 'GROW_CURVE_ATTACK_302':14.1784, 'GROW_CURVE_ATTACK_303':15.0801, 'GROW_CURVE_ATTACK_304':12.2249};
  var K_WEP101 = {'1':7.9587, '2':7.3781, '3':10.3503};
  var K_SUBP = 459.4, K_SUBE = 4.5946;
  var syncState = {ts:0, busy:false, checked:false};

  function kChar(curve, rank){
    curve = String(curve);
    if(/S5$/.test(curve)) return K_CHAR.S5;
    if(/S4$/.test(curve)) return K_CHAR.S4;
    return (rank >= 5) ? K_CHAR.S5 : K_CHAR.S4;   /* 未见过的曲线：按星级回退 */
  }
  function kWep(curve, rank){
    curve = String(curve);
    if(K_WEP[curve]) return K_WEP[curve];
    if(/_101$/.test(curve)) return K_WEP101[String(rank)] || 0;
    /* 未见过的曲线：按星级回退到同星级常用曲线 */
    if(rank >= 5) return K_WEP['GROW_CURVE_ATTACK_301'];
    if(rank === 4) return K_WEP['GROW_CURVE_ATTACK_201'];
    return K_WEP101[String(rank)] || 0;
  }
  function wDate(ts){
    if(!ts) return 0;
    var d = new Date(ts * 1000);
    return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  }
  function pad2(n){ return (n < 10 ? '0' : '') + n; }
  function stampText(ts){
    if(!ts) return '—';
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function countsText(){ return '角色 ' + DATA.chars.length + ' / 武器 ' + DATA.weapons.length + ' / 套装 ' + DATA.arts.length; }

  function fetchJSON(url, cb){
    var settled = false, ctrl = null, timer = null;
    function fin(err, data){
      if(settled) return;
      settled = true;
      if(timer) clearTimeout(timer);
      cb(err, data);
    }
    try{ if(window.AbortController) ctrl = new AbortController(); }catch(e){ ctrl = null; }
    timer = setTimeout(function(){ try{ if(ctrl) ctrl.abort(); }catch(e){} fin(new Error('timeout')); }, 12000);
    var opt = {cache:'no-store', credentials:'omit'};
    if(ctrl) opt.signal = ctrl.signal;
    try{
      fetch(url, opt).then(function(r){
        if(!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function(j){ fin(null, j); }).catch(function(e){ fin(e); });
    }catch(e){ fin(e); }
  }
  function apiGet(path, cb){
    var i = 0;
    (function next(){
      if(i >= SYNC_HOSTS.length){ cb(new Error('offline'), null); return; }
      fetchJSON(SYNC_HOSTS[i++] + path, function(err, j){
        if(err || !j || !j.data){ next(); return; }
        cb(null, j.data);
      });
    })();
  }
  function apiGetAll(kind, ids, cb){
    var n = ids.length, done = 0, out = [], idx = 0, active = 0, MAX = 4;
    if(!n){ cb(out); return; }
    function pump(){
      while(active < MAX && idx < n){
        active++;
        (function(id){
          apiGet(kind + '/' + id, function(err, d){
            active--; done++;
            if(!err && d) out.push(d);
            if(done >= n) cb(out); else pump();
          });
        })(ids[idx++]);
      }
    }
    pump();
  }

  /* --- 新条目 -> 计算器数据结构 --- */
  /* 材料类别：g 元素晶石 / s 地区特产 / d 怪物掉落 / b 首领材料 */
  function grpFromType(t){
    t = String(t || '');
    if(t === 'characterAscensionMaterial') return 'g';
    if(t.indexOf('localSpecialty') === 0) return 's';
    if(t === 'characterandWeaponEnhancementMaterial') return 'd';
    if(t === 'characterLevelUpMaterial') return 'b';
    if(t === 'weaponAscensionMaterial') return 'w';
    if(t === 'characterTalentMaterial') return 't';
    return '';
  }
  function matsFrom(d){
    var ids = [], ps = (d && d.upgrade && d.upgrade.promote) || [];
    ps.forEach(function(p){
      var ci = p.costItems || {};
      for(var k in ci){ if(ids.indexOf(k) < 0) ids.push(k); }
    });
    var pick = {}, rk = {};
    ids.forEach(function(i){
      var m = MI[i];
      if(!m || !m[2]) return;
      if(!pick[m[2]] || (m[3] || 0) > (rk[m[2]] || 0)){ pick[m[2]] = i; rk[m[2]] = m[3] || 0; }
    });
    return ['g','s','d','b'].map(function(g){ return pick[g]; }).filter(Boolean);
  }
  /* 天赋材料：取 哲学天赋书 / 三阶掉落 / 周本材料 / 智识之冕 各一件（同步新增角色时使用） */
  function talentFrom(d){
    var tot = {}, sks = (d && d.talent) || {};
    Object.keys(sks).forEach(function(k){
      var pr = (sks[k] && sks[k].promote) || {};
      Object.keys(pr).forEach(function(lv){
        var ci = (pr[lv] && pr[lv].costItems) || {};
        Object.keys(ci).forEach(function(id){ tot[id] = (tot[id] || 0) + ci[id]; });
      });
    });
    var pick = {}, rk = {};
    function take(key, id, r){
      if(!pick[key] || r > (rk[key] || 0)){ pick[key] = id; rk[key] = r; }
    }
    Object.keys(tot).forEach(function(id){
      var m = MI[id]; if(!m) return;
      var g = m[2], r = m[3] || 0;
      if(g === 't') take(r >= 5 ? 'crown' : 'book', id, r);
      else if(g === 'd') take('drop', id, r);
      else if(g === 'b') take('weekly', id, r);
    });
    return [pick.book, pick.drop, pick.weekly, pick.crown];
  }
  /* 武器材料：突破素材 + 两个怪物掉落序列各取最高档（同步新增武器时使用） */
  function weaponFrom(d){
    var W = {}, A = {}, B = {}, ci, i, m, ds;
    var sts = (d && d.upgrade && d.upgrade.promote) || [];
    sts.forEach(function(st){
      ci = st.costItems || {}; ds = [];
      Object.keys(ci).forEach(function(id){
        m = MI[id]; if(!m) return;
        if(m[2] === 'w'){ W[id] = (W[id] || 0) + ci[id]; }
        else if(m[2] === 'd'){ ds.push(id); }
      });
      if(ds.length >= 2){
        ds.sort(function(x, y){ return x - y; });
        i = ds[0]; A[i] = (A[i] || 0) + ci[i];
        i = ds[ds.length - 1]; B[i] = (B[i] || 0) + ci[i];
      } else if(ds.length === 1){
        i = ds[0]; A[i] = (A[i] || 0) + ci[i];
      }
    });
    function top(o){
      var ks = Object.keys(o);
      if(!ks.length) return [null, 0];
      ks.sort(function(x, y){ var rx = (MI[x] && MI[x][3]) || 0, ry = (MI[y] && MI[y][3]) || 0; return rx - ry || (x < y ? -1 : 1); });
      var k = ks[ks.length - 1];
      return [k, o[k]];
    }
    var t1 = top(W), t2 = top(A), t3 = top(B);
    return {m:[t1[0], t2[0], t3[0]], mq:[t1[1], t2[1], t3[1]]};
  }
  function buildChar(d){
    if(!d || !d.name) return null;
    var props = (d.upgrade && d.upgrade.prop) || [], A = null, D = null;
    props.forEach(function(p){
      if(p.propType === 'FIGHT_PROP_BASE_ATTACK') A = p;
      if(p.propType === 'FIGHT_PROP_BASE_DEFENSE') D = p;
    });
    if(!A || !D) return null;
    var ka = kChar(A.type, d.rank), kd = kChar(D.type, d.rank);
    if(!ka || !kd) return null;
    return {n:d.name, i:d.icon, r:d.rank, e:ELEM_CN[d.element] || '', w:d.weaponType,
      a1:Math.round(A.initValue), d1:Math.round(D.initValue),
      a9:Math.round(A.initValue * ka), d9:Math.round(D.initValue * kd), d:wDate(d.release),
      m:matsFrom(d), t:talentFrom(d)};
  }
  function buildWeapon(d, ver){
    if(!d || !d.name) return null;
    var props = (d.upgrade && d.upgrade.prop) || [], A = null, S = null;
    props.forEach(function(p){
      if(p.propType === 'FIGHT_PROP_BASE_ATTACK') A = p;
      else if(!S) S = p;
    });
    if(!A) return null;
    var k = kWep(A.type, d.rank);
    if(!k) return null;
    var sk = '', sv = '';
    if(S){
      sk = PROP_CN[S.propType] || '';
      var pct = (S.propType !== 'FIGHT_PROP_ELEMENT_MASTERY');
      var v = S.initValue * (pct ? K_SUBP : K_SUBE);
      sv = pct ? (Math.round(v * 10) / 10).toFixed(1) + '%' : String(Math.round(v));
    }
    var wf = weaponFrom(d);
    return {n:d.name, t:d.type, r:d.rank, a:Math.round(A.initValue * k), sk:sk, sv:sv, i:FALL(d.icon), ver:ver, m:wf.m, mq:wf.mq};
  }
  function buildArt(it, fallbackSo){
    if(!it || !it.name || !it.icon) return null;
    var aff = it.affixList || {}, keys = Object.keys(aff).sort(), a2 = '', a4 = '';
    keys.forEach(function(k){
      if(/0$/.test(k)){ if(!a2) a2 = aff[k]; } else { if(!a4) a4 = aff[k]; }
    });
    return {n:it.name, i:it.icon, a2:a2, a4:a4, so:(it.sortOrder || fallbackSo || 0), lv:it.levelList || []};
  }
  function isWeaponVariant(nm, have){
    if(/·真化$/.test(nm)) return true;
    var base = String(nm).split('·')[0];
    if(base !== nm && have[base]) return true;
    return false;
  }

  /* --- 三类图鉴比对 --- */
  function syncChars(cb){
    apiGet('avatar', function(err, data){
      if(err){ cb(err, []); return; }
      var have = {}, ids = [];
      DATA.chars.forEach(function(c){ have[c.n] = 1; });
      var items = (data && data.items) || {};
      Object.keys(items).forEach(function(k){
        var it = items[k];
        if(!it || !it.name || it.name === '旅行者' || have[it.name]) return;
        if(ids.indexOf(it.id) >= 0) return;
        ids.push(it.id);
      });
      if(ids.length > SYNC_MAX_NEW){ cb(new Error('too-many'), []); return; }
      apiGetAll('avatar', ids, function(list){
        var out = [];
        list.forEach(function(d){ var c = buildChar(d); if(c && !have[c.n]){ have[c.n] = 1; out.push(c); } });
        cb(null, out);
      });
    });
  }
  function syncWeapons(cb){
    apiGet('weapon', function(err, data){
      if(err){ cb(err, []); return; }
      var have = {}, ids = [];
      DATA.weapons.forEach(function(w){ have[w.n] = 1; });
      var items = (data && data.items) || {};
      Object.keys(items).forEach(function(k){
        var it = items[k];
        if(!it || !it.name) return;
        if(String(it.id).length >= 6) return;   /* 过渡 / 活动形态武器，图鉴不单列 */
        if(have[it.name] || isWeaponVariant(it.name, have)) return;
        if(ids.indexOf(it.id) >= 0) return;
        ids.push(it.id);
      });
      ids.sort(function(a, b){ return b - a; });
      if(ids.length > SYNC_MAX_NEW){ cb(new Error('too-many'), []); return; }
      apiGetAll('weapon', ids, function(list){
        var byId = {}, out = [];
        list.forEach(function(d){ byId[d.id] = d; });
        ids.forEach(function(id, i){
          var w = buildWeapon(byId[id], 900 - i * 0.01);
          if(w && !have[w.n]){ have[w.n] = 1; out.push(w); }
        });
        cb(null, out);
      });
    });
  }
  function syncArts(cb){
    apiGet('reliquary', function(err, data){
      if(err){ cb(err, []); return; }
      var have = {}, out = [];
      DATA.arts.forEach(function(a){ have[a.n] = 1; });
      var items = (data && data.items) || {};
      Object.keys(items).forEach(function(k){
        var it = items[k];
        if(!it || !it.name || have[it.name]) return;
        var a = buildArt(it, 0);
        if(a && !have[a.n]){ have[a.n] = 1; out.push(a); }
      });
      if(out.length > SYNC_MAX_NEW){ cb(new Error('too-many'), []); return; }
      cb(null, out);
    });
  }

  /* --- 合并 / 缓存 --- */
  /* 材料索引：与角色 / 武器 / 套装一起同步拉取，保证同步到的新角色也能显示突破材料 */
  function syncMatIndex(cb){
    apiGet('material', function(err, data){
      if(err || !data || !data.items){ cb(err || new Error('no-material-index'), []); return; }
      var items = data.items, out = [];
      Object.keys(items).forEach(function(k){
        var it = items[k];
        if(!it || !it.name || !it.icon) return;
        k = String(it.id);
        if(MI[k]) return;
        var g = grpFromType(it.type);
        if(!g) return;
        out.push([k, it.name, it.icon, g, it.rank]);
      });
      cb(null, out);
    });
  }
  function mergeMats(list){
    var n = 0;
    (list || []).forEach(function(x){
      if(x && x[0] && !MI[x[0]]){ MI[x[0]] = [x[1], x[2], x[3], x[4]]; n++; }
    });
    return n;
  }
  function mergeCatalog(target, list){
    var have = {}, n = 0;
    DATA[target].forEach(function(x){ have[x.n] = 1; });
    (list || []).forEach(function(x){
      if(x && x.n && !have[x.n]){ DATA[target].push(x); have[x.n] = 1; n++; }
    });
    return n;
  }
  function loadSyncCache(){
    var raw = null;
    try{ raw = localStorage.getItem(SYNC_KEY); }catch(e){ raw = null; }
    if(!raw) return;
    var dump = null;
    try{ dump = JSON.parse(raw); }catch(e){ dump = null; }
    if(!dump) return;
    mergeCatalog('chars', dump.chars);
    mergeCatalog('weapons', dump.weapons);
    mergeCatalog('arts', dump.arts);
    syncState.ts = dump.ts || 0;
  }
  function saveCatalog(chars, weapons, arts, mats){
    var dump = {ts:Date.now(), chars:chars || [], weapons:weapons || [], arts:arts || [], mi:mats || []};
    try{ localStorage.setItem(SYNC_KEY, JSON.stringify(dump)); }catch(e){}
    mergeMats(dump.mi);
    var c = mergeCatalog('chars', dump.chars);
    var w = mergeCatalog('weapons', dump.weapons);
    var a = mergeCatalog('arts', dump.arts);
    syncState.ts = dump.ts;
    return {c:c, w:w, a:a};
  }

  /* --- 界面 --- */
  function paintSync(mode, txt){
    document.querySelectorAll('.syncbar').forEach(function(bar){
      bar.className = 'syncbar' + (mode === 'ok' ? ' on' : (mode === 'err' ? ' err' : ''));
      var t = bar.querySelector('.syncTxt');
      if(t) t.textContent = txt;
      var b = bar.querySelector('.syncBtn');
      if(b){ b.disabled = (mode === 'run'); b.textContent = (mode === 'run' ? '同步中…' : '检查更新'); }
    });
  }
  function renderCatalog(){
    renderCharFilters(); filterChars();
    renderWpTypes(); filterWeapons();
    renderArtGrid(DATA.arts);
  }
  function finishSync(err){
    syncState.busy = false;
    paintSync('err', '数据源暂时无法连接，正在使用内置图鉴数据（' + countsText() + '），可稍后重试');
  }
  function runSync(){
    if(syncState.busy) return;
    syncState.busy = true;
    paintSync('run', '正在连接图鉴数据源…');
    syncMatIndex(function(e0, ms){
      if(e0) ms = [];   /* 材料索引失败不阻断主同步 */
      syncChars(function(e1, cs){
      if(e1){ finishSync(e1); return; }
      syncWeapons(function(e2, ws){
        if(e2){ finishSync(e2); return; }
        syncArts(function(e3, as){
          if(e3){ finishSync(e3); return; }
          var got = saveCatalog(cs, ws, as, ms);
          syncState.busy = false;
          renderCatalog();
          paintSync('ok', '已同步 · ' + stampText(syncState.ts) + ' · 本次新增 角色 ' + got.c + ' / 武器 ' + got.w + ' / 套装 ' + got.a + ' ｜ 当前共 ' + countsText());
        });
      });
      });
    });
  }
  function autoSyncCatalog(){
    if(syncState.checked) return;
    syncState.checked = true;
    if(Date.now() - (syncState.ts || 0) < SYNC_TTL) return;
    runSync();
  }

  /* ===== 排序：五星在前、四星在后；同星级按实装时间由新到旧 ===== */
  function orderChars(list){
    return list.slice().sort(function(a, b){
      if((a.r||0) !== (b.r||0)) return (b.r||0) - (a.r||0);
      if((a.d||0) !== (b.d||0)) return (b.d||0) - (a.d||0);
      return 0;
    });
  }
  function orderWeapons(list){
    return list.slice().sort(function(a, b){
      if((a.r||0) !== (b.r||0)) return (b.r||0) - (a.r||0);
      if((a.ver||0) !== (b.ver||0)) return (b.ver||0) - (a.ver||0);
      return 0;
    });
  }
  /* 圣遗物星级：lv 中含 5 即 5 星套装，含 4 为 4 星，依次向下 */
  function artStar(a){
    var lv = (a && a.lv) || [];
    for(var s = 5; s >= 1; s--){ if(lv.indexOf(s) >= 0) return s; }
    return 1;
  }
  /* 圣遗物排序：五星在前、四星在后；同星级按实装时间由新到旧（so 为观测枢图鉴序号，越大越新） */
  function orderArts(list){
    return list.slice().sort(function(a, b){
      var sa = artStar(a), sb = artStar(b);
      if(sa !== sb) return sb - sa;
      if((a.so||0) !== (b.so||0)) return (b.so||0) - (a.so||0);
      return 0;
    });
  }

  /* ===== 角色图鉴：元素筛选按钮（位于搜索框左侧） ===== */
  var charFilter = '全部';
  var CELES = ['风','岩','雷','草','水','火','冰'];
  function renderCharFilters(){
    var row = $('charFilterRow');
    if(!row) return;
    row.innerHTML = ['全部'].concat(CELES).map(function(t){
      var on = (t === charFilter);
      if(t === '全部'){
        return '<button type="button" data-ec="全部" class="' + (on ? 'on' : '') + '"'
          + (on ? ' style="background:var(--brand);color:#fff;border-color:transparent"' : '') + '>全部</button>';
      }
      var col = EMAP[t] || '#7b918f';
      var st = on
        ? 'background:' + col + ';color:#fff;border-color:transparent'
        : 'background:' + col + '1f;color:' + col + ';border-color:' + col + '55';
      return '<button type="button" data-ec="' + esc(t) + '" class="el ' + (on ? 'on' : '') + '" style="' + st + '">' + esc(t) + '</button>';
    }).join('');
    row.querySelectorAll('[data-ec]').forEach(function(b){
      b.addEventListener('click', function(){
        charFilter = b.getAttribute('data-ec'); renderCharFilters(); filterChars();
      });
    });
  }

  /* ===== 角色图鉴 ===== */
  function renderCharGrid(list){
    var g = $('charGrid');
    g.className = 'scrollY grid7 gridIn';
    g.innerHTML = list.map(function(c, i){
      var col = EMAP[c.e] || '#7b918f';
      return '<button type="button" data-ci="' + i + '" class="cell" title="' + esc(c.n) + '">'
        + '<span class="box" style="background:linear-gradient(150deg,' + col + '22,rgba(28,109,104,.05))">'
        + '<img src="' + ICON(c.i) + '" alt="' + esc(c.n) + '" loading="lazy" onerror="window.__imgErr(this)" referrerpolicy="no-referrer" data-fall="' + FALL(c.i) + '" data-ph="' + initial(c.n) + '" data-phcls="" style="border-radius:12px">'
        + '</span>'
        + '<span class="cn">' + esc(c.n) + '</span>'
        + '<span class="elTag" style="background:' + col + '">' + esc(c.e || '无') + ' · ' + c.r + '星</span>'
        + '</button>';
    }).join('') || '<p class="empty">没有找到匹配的角色</p>';
    $('charCount').textContent = '数据来源：原神观测枢 · 米游社 ｜ 五星在前，同星级按实装时间由新到旧 ｜ 共 '
      + DATA.chars.length + ' 位角色'
      + (charFilter !== '全部' ? '（' + charFilter + '元素 ' + list.length + ' 位）' : (list.length !== DATA.chars.length ? '（筛选出 ' + list.length + ' 位）' : ''))
      + ' · 点击头像回填面板';
    g.querySelectorAll('[data-ci]').forEach(function(b){
      b.addEventListener('click', function(){
        state.char = list[parseInt(b.getAttribute('data-ci'), 10)];
        closeModal('charModal'); renderChar(); compute();
      });
    });
  }
  function filterChars(){
    var q = $('charSearch').value.trim().toLowerCase();
    var out;
    var exact = q ? DATA.chars.filter(function(c){ return String(c.n||'').toLowerCase() === q; }) : [];
    if(exact.length){
      out = exact;   /* 精确名称：单独显示该角色，不受类别筛选影响 */
    }else{
      var base = (charFilter === '全部') ? DATA.chars : DATA.chars.filter(function(c){ return c.e === charFilter; });
      out = q ? base.filter(function(c){
        return String(c.n||'').toLowerCase().indexOf(q) >= 0 || String(c.e||'').toLowerCase().indexOf(q) >= 0;
      }) : base;
    }
    renderCharGrid(orderChars(out));
  }

  /* ===== 武器图鉴 ===== */
  var wpFilter = '全部';
  function renderWpTypes(){
    var row = $('wpTypeRow');
    if(!row) return;
    var list = ['全部'].concat(WTYPES);
    row.innerHTML = list.map(function(t){
      var on = (t === wpFilter);
      return '<button type="button" data-wt="' + esc(t) + '" class="' + (on ? 'on' : '') + '"'
        + (on ? ' style="background:var(--brand);color:#fff;border-color:transparent"' : '') + '>' + esc(WTYPE_LABEL[t] || t) + '</button>';
    }).join('');
    row.querySelectorAll('[data-wt]').forEach(function(b){
      b.addEventListener('click', function(){ wpFilter = b.getAttribute('data-wt'); renderWpTypes(); filterWeapons(); });
    });
  }
  function renderWpGrid(list){
    var g = $('wpGrid');
    g.className = 'scrollY grid7 gridIn';
    g.innerHTML = list.map(function(w, i){
      return '<button type="button" data-wi="' + i + '" class="cell" title="' + esc(w.n) + '">'
        + '<span class="box" style="background:linear-gradient(150deg,rgba(192,151,63,.16),rgba(28,109,104,.06))">'
        + '<img src="' + esc(w.i) + '" alt="' + esc(w.n) + '" loading="lazy" onerror="window.__imgErr(this)" referrerpolicy="no-referrer" data-ph="' + initial(w.n) + '" data-phcls="">'
        + '</span>'
        + '<span class="cn">' + esc(w.n) + '</span>'
        + '<span class="cm">' + esc(w.t) + ' · ' + esc(STAR(w.r)) + '</span>'
        + '<span class="tag2">攻' + w.a + (w.sk ? ' · ' + esc(w.sk) : '') + '</span>'
        + '</button>';
    }).join('') || '<p class="empty">没有找到匹配的武器</p>';
    $('wpCount').textContent = '数据来源：原神观测枢 · 米游社 ｜ 五星在前，同星级按实装时间由新到旧 ｜ 共 '
      + DATA.weapons.length + ' 把武器'
      + (wpFilter !== '全部' ? '（' + (WTYPE_LABEL[wpFilter] || wpFilter) + ' ' + list.length + ' 把）' : (list.length !== DATA.weapons.length ? '（筛选出 ' + list.length + ' 把）' : ''))
      + ' · 基础攻击力为 90 级满级值';
    g.querySelectorAll('[data-wi]').forEach(function(b){
      b.addEventListener('click', function(){
        state.weapon = list[parseInt(b.getAttribute('data-wi'), 10)];
        closeModal('weaponModal'); renderWeapon(); compute();
      });
    });
  }
  function filterWeapons(){
    var q = $('wpSearch').value.trim().toLowerCase();
    var m = DATA.weapons.filter(function(w){
      if(wpFilter !== '全部' && w.t !== wpFilter) return false;
      if(!q) return true;
      return String(w.n||'').toLowerCase().indexOf(q) >= 0 || String(w.t||'').toLowerCase().indexOf(q) >= 0 || String(w.sk||'').toLowerCase().indexOf(q) >= 0;
    });
    renderWpGrid(orderWeapons(m));
  }

  /* ===== 圣遗物图鉴 ===== */
  function renderArtGrid(list){
    list = orderArts(list);
    var g = $('artGrid');
    g.className = 'scrollY grid7 gridIn';
    g.innerHTML = list.map(function(a, i){
      return '<button type="button" data-ai="' + i + '" class="cell" title="' + esc(a.n) + '">'
        + '<span class="box" style="background:linear-gradient(150deg,rgba(192,151,63,.16),rgba(28,109,104,.06))">'
        + '<img src="' + ICON(a.i) + '" alt="' + esc(a.n) + '" loading="lazy" onerror="window.__imgErr(this)" referrerpolicy="no-referrer" data-fall="' + FALL(a.i) + '" data-ph="' + initial(a.n) + '" data-phcls="" style="border-radius:12px">'
        + '</span>'
        + '<span class="cn">' + esc(a.n) + '</span>'
        + '<span class="cm">' + artStar(a) + '星套装</span>'
        + '</button>';
    }).join('') || '<p class="empty">没有找到匹配的圣遗物套装</p>';
    $('artCount').textContent = '数据来源：原神观测枢圣遗物图鉴 ｜ 五星在前，同星级按实装时间由新到旧 ｜ 共 ' + DATA.arts.length + ' 套'
      + (list.length !== DATA.arts.length ? '（筛选出 ' + list.length + ' 套）' : '') + ' · 选择后自动挂载图标并计入套装效果';
    g.querySelectorAll('[data-ai]').forEach(function(b){
      b.addEventListener('click', function(){
        state.set = list[parseInt(b.getAttribute('data-ai'), 10)];
        closeModal('artModal'); renderSet(); renderSlots(); compute();
      });
    });
  }
  function filterArts(){
    var q = $('artSearch').value.trim().toLowerCase();
    if(!q){ renderArtGrid(DATA.arts); return; }
    var m = DATA.arts.filter(function(a){
      return String(a.n||'').toLowerCase().indexOf(q) >= 0 || String((a.a2||'') + (a.a4||'')).toLowerCase().indexOf(q) >= 0;
    });
    renderArtGrid(m);
  }

  /* ===== 主词条弹窗 ===== */
  var mainCtx = null;
  function openMain(slotKey){
    mainCtx = slotKey;
    var slot = SLOTS.filter(function(s){ return s.k === slotKey; })[0];
    $('mainTitle').textContent = slot.n + ' · 选择主词条';
    var opts = MAIN[slotKey];
    var cur = state.slots[slotKey].main;
    $('mainList').innerHTML = opts.map(function(m, i){
      var on = (i === cur);
      return '<button type="button" data-mi="' + i + '" class="' + (on ? 'sel-outline ' : '') + '" style="' + (on ? 'background:rgba(47,161,151,.12);' : '') + '">'
        + '<span class="mn">' + esc(m.n) + '</span>'
        + '<span class="mv">+' + m.v + (m.u || '') + '</span>'
        + (on ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L19 7"/></svg>' : '')
        + '</button>';
    }).join('');
    $('mainList').querySelectorAll('[data-mi]').forEach(function(b){
      b.addEventListener('click', function(){
        state.slots[mainCtx].main = parseInt(b.getAttribute('data-mi'), 10);
        closeModal('mainModal'); renderSlots(); compute();
      });
    });
    openModal('mainModal');
  }

  /* ===== 背景立绘：选中角色后在窗口铺满对应立绘（观测枢优先，enka 兜底） ===== */
  var bgChain = [];
  function stageMobile(){ return window.innerWidth <= 820; }
  function setStageBg(c){
    var bg = $('stageBg');
    if(!bg) return;
    if(!c || !c.i){ bgChain = []; bg.classList.remove('on'); bg.removeAttribute('src'); return; }
    var rec = PORTRAITS[c.n] || {};
    var mob = stageMobile();
    var first = mob ? (rec.tall || rec.wide) : (rec.wide || rec.tall);
    bgChain = [];
    if(first) bgChain.push(first);
    if(rec.wide && rec.wide !== first) bgChain.push(rec.wide);
    if(rec.tall && rec.tall !== first) bgChain.push(rec.tall);
    bgChain.push(PORTRAIT(c.i));
    bgChain.push(PORTRAIT_FALL(c.i));
    (function load(i){
      if(i >= bgChain.length){ bg.classList.remove('on'); bg.removeAttribute('src'); return; }
      bg.onload = function(){ bg.classList.add('on'); };
      bg.onerror = function(){ load(i + 1); };
      bg.setAttribute('src', bgChain[i]);
    })(0);
  }

  /* ===== 渲染：角色 / 武器 / 套装 ===== */
  function renderChar(){
    var c = state.char;
    var wrap = $('charIconWrap');
    if(!c){
      $('charName').textContent = '未选择角色';
      $('charMeta').textContent = '点击打开角色图鉴进行选择';
      renderCharMats(null); renderCharTal(null);
      wrap.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="var(--brand)" stroke-width="1.6"><circle cx="12" cy="8" r="3.6"/><path d="M4.6 20c.9-3.9 3.8-6 7.4-6s6.5 2.1 7.4 6" stroke-linecap="round"/></svg>';
      wrap.style.background = 'rgba(28,109,104,.08)';
      setStageBg(null);
      return;
    }
    wrap.innerHTML = '<img src="' + ICON(c.i) + '" alt="' + esc(c.n) + '" onerror="window.__imgErr(this)" referrerpolicy="no-referrer" data-fall="' + FALL(c.i) + '" data-ph="' + initial(c.n) + '">';
    wrap.style.background = (EMAP[c.e] || '#7b918f') + '22';
    $('charName').textContent = c.n;
    $('charMeta').textContent = (c.e ? c.e + '元素' : '元素与旅行者相同') + ' · ' + c.r + '星 · ' + WTYPE[c.w] + ' · ' + state.level + '级基础面板（无武器）';
    renderCharMats(c); renderCharTal(c);
    setStageBg(c);
  }
  /* 单条材料：图标 + 名称 + 需求数量 */
  function matChip(id, qty, alt){
    var m = MI[id];
    if(!m) return '';
    return '<span class="mt' + (alt ? ' mtalto' : '') + '" title="' + esc(m[0]) + ' · 需要 ' + qty + ' 个">'
      + '<img src="' + ICON(m[1]) + '" alt="' + esc(m[0]) + '" onerror="window.__imgErr(this)" referrerpolicy="no-referrer" data-fall="' + FALL(m[1]) + '" data-ph="' + initial(m[0]) + '">'
      + '<span class="mtn">' + esc(m[0]) + '</span>'
      + '<span class="mtq">×' + qty + '</span></span>';
  }
  /* 材料行：标签 + 若干条材料 */
  function matRow(box, label, ids, qty, alt){
    if(!box) return;
    var html = '';
    (ids || []).forEach(function(id, i){
      var q = qty ? (qty[i] || 0) : 0;
      if(!id || !q) return;
      html += matChip(id, q, alt);
    });
    if(!html){ box.style.display = 'none'; box.innerHTML = ''; return; }
    box.innerHTML = '<span class="mlab">' + label + '</span>' + html;
    box.style.display = 'flex';
  }
  /* 突破材料：内置图鉴按角色名取，同步新增的角色用其自带材料表
     顺序为 元素晶石 -> 地区特产 -> 怪物掉落 -> 首领材料 */
  function matsOf(c){
    if(!c) return [];
    var ids = CM[c.n];
    if(ids && ids.length) return ids;
    return (c.m || []);
  }
  /* 天赋材料：内置图鉴按角色名取，同步新增的角色用其自带材料表
     顺序为 哲学天赋书 -> 怪物掉落 -> 周本材料 -> 智识之冕 */
  function talOf(c){
    if(!c) return [];
    var ids = TM[c.n];
    if(ids && ids.length) return ids;
    return (c.t || []);
  }
  /* 武器材料：突破素材 + 两个怪物掉落序列 */
  function wmatsOf(w){
    if(!w) return {ids:[], qty:[]};
    var v = WM[w.n];
    if(v && v.length) return {ids:v.slice(0, 3), qty:v.slice(3, 6)};
    return {ids:(w.m || []), qty:(w.mq || [])};
  }
  function renderCharMats(c){
    matRow($('charMats'), '突破材料 · 1→90', matsOf(c), QCB, false);
  }
  function renderCharTal(c){
    matRow($('charTal'), '天赋材料 · 三技能满级', talOf(c), QCT, true);
  }
  function renderWpMats(w){
    var wm = wmatsOf(w);
    matRow($('wpMats'), '武器材料 · 1→90', wm.ids, wm.qty, false);
  }
  function renderWeapon(){
    var w = state.weapon;
    var wrap = $('wpIconWrap');
    if(!w){
      $('wpName').textContent = '未选择武器';
      $('wpMeta').textContent = '点击查看武器图鉴';
      $('wpInfo').textContent = '选择武器后自动计入基础攻击力与副词条';
      renderWpMats(null);
      wrap.className = 'micon ic-ph';
      wrap.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="var(--brand)" stroke-width="1.7"><path d="M14 4l6 6M4 20l10-10M4 20l1-4M4 20l4-1"/></svg>';
      return;
    }
    wrap.className = 'micon';
    wrap.style.background = 'rgba(192,151,63,.14)';
    wrap.innerHTML = '<img src="' + esc(w.i) + '" alt="' + esc(w.n) + '" onerror="window.__imgErr(this)" referrerpolicy="no-referrer" data-ph="' + initial(w.n) + '">';
    $('wpName').textContent = w.n;
    $('wpMeta').textContent = w.t + ' · ' + STAR(w.r) + ' · 90级';
    $('wpInfo').innerHTML = '基础攻击力 <b class="v-g">+' + w.a + '</b>'
      + (w.sk ? ' ｜ 副词条 <b class="v-g">' + esc(w.sk) + (w.sv ? ' ' + esc(w.sv) : '') + '</b>' : ' ｜ 无副词条');
    renderWpMats(w);
  }
  function renderSet(){
    var a = state.set;
    if(!a){
      $('setName').textContent = '未选择套装';
      $('setMeta').textContent = '点击查看圣遗物图鉴';
      $('setIconWrap').className = 'micon ic-ph';
      $('setIconWrap').innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="var(--brand)" stroke-width="1.7"><path d="M12 3.5 14 9l5.5.3-4.3 3.3 1.5 5.3L12 15l-4.7 2.9 1.5-5.3L4.5 9.3 10 9z"/></svg>';
      $('setEff').innerHTML = '<p style="margin:0">选择套装后自动挂载五个位面图标，并计入套装效果</p>';
      return;
    }
    $('setName').textContent = a.n;
    $('setMeta').textContent = (a.lv && a.lv.indexOf(5) >= 0 ? '5星套装' : '4星套装') + ' · 点击更换';
    $('setIconWrap').className = 'micon';
    $('setIconWrap').style.background = 'rgba(192,151,63,.14)';
    $('setIconWrap').innerHTML = '<img src="' + ICON(a.i) + '" alt="' + esc(a.n) + '" onerror="window.__imgErr(this)" referrerpolicy="no-referrer" data-fall="' + FALL(a.i) + '" data-ph="' + initial(a.n) + '">';
    var sum = setSummary();
    var box = '';
    if(a.a2) box += '<p style="margin:0 0 3px"><b style="color:var(--brand)">2件套</b> ' + br(a.a2) + '</p>';
    if(a.a4) box += '<p style="margin:0"><b style="color:var(--gold)">4件套</b> ' + br(a.a4) + '</p>';
    var html = '<div class="effBox">' + box + '</div>'
      + '<label class="switch"><input type="checkbox" id="fourToggle"' + (state.useFour ? ' checked' : '') + '> 计入 4 件套效果</label>'
      + '<p style="margin:4px 0 0;color:var(--brand)">当前计入：' + (sum || '无影响攻击/防御/精通面板的效果') + '</p>';
    $('setEff').innerHTML = html;
    var tg = $('fourToggle');
    if(tg) tg.addEventListener('change', function(){ state.useFour = tg.checked; renderSet(); compute(); });
  }
  function setSummary(){
    var b = mergeBonus();
    var parts = [];
    if(b.atkp) parts.push('攻击力+' + trim(b.atkp) + '%');
    if(b.atk) parts.push('攻击力+' + trim(b.atk));
    if(b.defp) parts.push('防御力+' + trim(b.defp) + '%');
    if(b.def) parts.push('防御力+' + trim(b.def));
    if(b.em) parts.push('元素精通+' + trim(b.em));
    if(b.cr) parts.push('暴击率+' + trim(b.cr) + '%');
    if(b.cd) parts.push('暴击伤害+' + trim(b.cd) + '%');
    if(b.er) parts.push('充能+' + trim(b.er) + '%');
    return parts.join(' · ');
  }
  function trim(n){ return Math.round(n * 10) / 10; }

  /* ===== 渲染：五个位面 ===== */
  var SLOT_HOST = {flower:'slotA', plume:'slotB', sands:'slotC', goblet:'slotD', circlet:'slotE'};
  function slotIcon(set, s){
    if(!set) return null;
    var id = setOf(set.i);
    return id ? 'UI_RelicIcon_' + id + '_' + s.idx : null;
  }
  /* ===== 副词条：可见范围 / 生效值 / 显示 ===== */
  function visSubs(slotKey){
    var st = state.slots[slotKey];
    var mk = (st && st.main != null && MAIN[slotKey][st.main]) ? MAIN[slotKey][st.main].k : '';
    var ban = MAIN_SUB[mk] || '';
    return SUBS.filter(function(sb){ return sb.k !== ban; });
  }
  function subText(v, sb){ return (sb.u ? trim(v) + '%' : String(Math.round(v))); }
  function subValue(slotKey, sb){
    var st = state.slots[slotKey];
    var raw = st.subs[sb.k];
    if(raw !== '' && raw != null && isFinite(parseFloat(raw))) return { v: parseFloat(raw), src:'in' };
    var t = st.tiers[sb.k] || 0;
    if(t > 0) return { v: sb.b * (t + 1), src:'tier' };
    return { v: 0, src:'none' };
  }
  function refreshSubRow(slotKey, sk){
    var host = $(SLOT_HOST[slotKey]); if(!host) return;
    var st = state.slots[slotKey];
    var sb = SUBS.filter(function(x){ return x.k === sk; })[0];
    var row = host.querySelector('[data-sub-item="' + sk + '"]');
    if(!sb || !row) return;
    var vv = subValue(slotKey, sb);
    var out = row.querySelector('.subOut');
    if(out){
      out.textContent = vv.src === 'none' ? '未计入' : subText(vv.v, sb);
      out.className = 'subOut' + (vv.src === 'none' ? ' off' : '');
    }
    row.querySelectorAll('.tierBtn').forEach(function(b){
      var on = parseInt(b.getAttribute('data-n'), 10) === (st.tiers[sk] || 0);
      b.className = 'tierBtn' + (on ? ' on' : '');
    });
  }
  function renderSlots(){
    SLOTS.forEach(function(s){ $(SLOT_HOST[s.k]).innerHTML = buildSlot(s); });
    SLOTS.forEach(function(s){
      var host = $(SLOT_HOST[s.k]);
      var mp = host.querySelector('.mainPick');
      if(mp && !s.fix) mp.addEventListener('click', function(){ openMain(s.k); });
      host.querySelectorAll('.tierBtn').forEach(function(b){
        b.addEventListener('click', function(){
          var k = b.getAttribute('data-tier'), n = parseInt(b.getAttribute('data-n'), 10);
          var st = state.slots[s.k];
          st.tiers[k] = (st.tiers[k] === n) ? 0 : n;
          st.subs[k] = '';
          renderSlots(); compute();
        });
      });
      host.querySelectorAll('[data-sub]').forEach(function(inp){
        inp.addEventListener('input', function(){
          var k = inp.getAttribute('data-sub');
          var st = state.slots[s.k];
          st.subs[k] = inp.value;
          if(inp.value !== '') st.tiers[k] = 0;
          refreshSubRow(s.k, k);
          compute();
        });
      });
    });
  }
  function buildSlot(s){
    var st = state.slots[s.k];
    var m = st.main != null ? MAIN[s.k][st.main] : null;
    var mainLabel = m ? (m.n + ' +' + m.v + (m.u || '')) : '点击选择主词条';
    var icon = slotIcon(state.set, s);
    var iconHtml = icon
      ? '<img src="' + ICON(icon) + '" alt="' + esc(s.n) + '" loading="lazy" onerror="window.__imgErr(this)" referrerpolicy="no-referrer" data-fall="' + FALL(icon) + '" data-ph="' + s.n.charAt(2) + '" data-phcls="">'
      : '<span class="ic-ph" style="width:30px;height:30px"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="var(--brand)" stroke-width="1.7"><path d="M12 3.5 14 9l5.5.3-4.3 3.3 1.5 5.3L12 15l-4.7 2.9 1.5-5.3L4.5 9.3 10 9z"/></svg></span>';
    var vs = visSubs(s.k);
    var subHtml = vs.map(function(sb){
      var t = st.tiers[sb.k] || 0;
      var vv = subValue(s.k, sb);
      var outTxt = vv.src === 'none' ? '未计入' : subText(vv.v, sb);
      var btns = [1,2,3,4,5].map(function(n){
        return '<button type="button" class="tierBtn' + (n === t ? ' on' : '') + '" data-tier="' + sb.k + '" data-n="' + n + '" title="强化 ' + n + ' 次 · ' + subText(sb.b * (n + 1), sb) + '">' + n + '</button>';
      }).join('');
      return '<div class="subItem" data-sub-item="' + sb.k + '">'
        + '<span class="subN">' + sb.n + '</span>'
        + '<span class="subB" title="五星副词条未强化最大基础值">基础 ' + subText(sb.b, sb) + '</span>'
        + '<div class="tierGrp">' + btns + '</div>'
        + '<input class="numIn subIn" type="number" inputmode="decimal" step="0.1" min="0" placeholder="0" data-sub="' + sb.k + '" value="' + esc(st.subs[sb.k] || '') + '">'
        + '<span class="subOut' + (vv.src === 'none' ? ' off' : '') + '" data-out="' + sb.k + '">' + outTxt + '</span>'
        + '</div>';
    }).join('');
    var mainHtml = s.fix
      ? '<div class="mainPick fixed">'
          + '<span class="k">主词条 · 固定</span>'
          + '<span class="v"><span class="t">' + esc(mainLabel) + '</span></span>'
          + '</div>'
      : '<button type="button" class="mainPick">'
          + '<span class="k">主词条</span>'
          + '<span class="v"><span class="t">' + esc(mainLabel) + '</span>'
          + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></span>'
          + '</button>';
    return '<article class="slot">'
      + '<div class="srow"><span class="sicon">' + iconHtml + '</span><span class="sname">' + s.n + '</span></div>'
      + mainHtml
      + '<div class="subsTitle">副词条<i>' + vs.length + ' 条 · 次数按 基础×(1+次数) 计入</i></div>'
      + '<div class="subs">' + subHtml + '</div>'
      + '</article>';
  }

  /* ===== 计算 ===== */
  function compute(){
    var L = state.level, c = state.char;
    var cAtk = baseAtk(c, L);
    var cDef = baseDef(c, L);
    var wAtk = state.weapon ? state.weapon.a : 0;
    var baseATK = cAtk + wAtk;
    var baseDEF = cDef;

    var ws = parseWeaponSub(state.weapon);
    var sb = mergeBonus();

    var b = {atkp:0, atkf:0, defp:0, deff:0, hpp:0, hp:0, em:0, er:0, cr:0, cd:0};
    SLOTS.forEach(function(s){
      var st = state.slots[s.k];
      if(st.main != null){
        var m = MAIN[s.k][st.main];
        if(m.k === 'atkp') b.atkp += m.v;
        else if(m.k === 'atk_f') b.atkf += m.v;
        else if(m.k === 'defp') b.defp += m.v;
        else if(m.k === 'hpp') b.hpp += m.v;
        else if(m.k === 'em') b.em += m.v;
        else if(m.k === 'er') b.er += m.v;
        else if(m.k === 'cr') b.cr += m.v;
        else if(m.k === 'cd') b.cd += m.v;
      }
      visSubs(s.k).forEach(function(sb2){
        var vv = subValue(s.k, sb2);
        if(vv.src === 'none') return;
        if(sb2.k === 'atkp') b.atkp += vv.v;
        else if(sb2.k === 'atk') b.atkf += vv.v;
        else if(sb2.k === 'defp') b.defp += vv.v;
        else if(sb2.k === 'def') b.deff += vv.v;
        else if(sb2.k === 'hpp') b.hpp += vv.v;
        else if(sb2.k === 'hp') b.hp += vv.v;
        else if(sb2.k === 'em') b.em += vv.v;
        else if(sb2.k === 'er') b.er += vv.v;
        else if(sb2.k === 'cr') b.cr += vv.v;
        else if(sb2.k === 'cd') b.cd += vv.v;
      });
    });
    b.atkp += ws.atkp + sb.atkp;
    b.atkf += sb.atk;
    b.defp += ws.defp + sb.defp;
    b.deff += sb.def;
    b.hpp  += ws.hpp + sb.hpp;
    b.hp   += sb.hp;
    b.em   += ws.em + sb.em;
    b.er   += ws.er + sb.er;
    b.cr   += ws.cr + sb.cr;
    b.cd   += ws.cd + sb.cd;

    var totalATK = baseATK * (1 + b.atkp / 100) + b.atkf;
    var totalDEF = baseDEF * (1 + b.defp / 100) + b.deff;
    var totalEM  = b.em;
    var totalCR  = 5 + b.cr;
    var totalCD  = 50 + b.cd;
    var totalER  = 100 + b.er;
    var has = !!c;

    $('atkTotal').textContent = has ? Math.round(totalATK).toLocaleString('en-US') : '—';
    $('defTotal').textContent = has ? Math.round(totalDEF).toLocaleString('en-US') : '—';
    $('emTotal').textContent  = has ? Math.round(totalEM).toLocaleString('en-US') : '—';
    $('crTotal').textContent  = trim(totalCR) + '%';
    $('cdTotal').textContent  = trim(totalCD) + '%';
    $('erTotal').textContent  = trim(totalER) + '%';

    var lvTxt = L + '级';
    $('atkBreak').innerHTML = has
      ? '基础 <b class="v-b">' + baseATK + '</b>（角色 ' + cAtk + ' + 武器 ' + wAtk + '）｜ 攻击力 <b class="v-g">+' + trim(b.atkp) + '%</b> ｜ 固定 <b class="v-b">+' + Math.round(b.atkf) + '</b>'
      : '基础 — ｜ 攻击力 — ｜ 固定 —';
    $('defBreak').innerHTML = has
      ? '基础 <b class="v-b">' + baseDEF + '</b>（' + lvTxt + '）｜ 防御力 <b class="v-g">+' + trim(b.defp) + '%</b> ｜ 固定 <b class="v-b">+' + Math.round(b.deff) + '</b>'
      : '基础 — ｜ 防御力 — ｜ 固定 —';
    $('emBreak').innerHTML = '角色基础 <b class="v-b">0</b> ｜ 圣遗物 + 武器 + 套装 <b class="v-g">+' + Math.round(totalEM) + '</b>';
    $('crBreak').innerHTML = '角色基础 <b class="v-b">5.0%</b> ｜ 圣遗物 + 武器 + 套装 <b class="v-g">+' + trim(b.cr) + '%</b>';
    $('cdBreak').innerHTML = '角色基础 <b class="v-b">50.0%</b> ｜ 圣遗物 + 武器 + 套装 <b class="v-g">+' + trim(b.cd) + '%</b>';
    $('erBreak').innerHTML = '角色基础 <b class="v-b">100.0%</b> ｜ 圣遗物 + 武器 + 套装 <b class="v-g">+' + trim(b.er) + '%</b>';
  }

  /* ===== 弹窗控制 ===== */
  function openModal(id){ $(id).classList.add('on'); document.body.style.overflow = 'hidden'; }
  function closeModal(id){ $(id).classList.remove('on'); document.body.style.overflow = ''; }
  function anyOpen(){
    var ids = ['charModal','weaponModal','artModal','mainModal'];
    for(var i=0;i<ids.length;i++){ if($(ids[i]).classList.contains('on')) return ids[i]; }
    return null;
  }

  function setLevel(l){
    state.level = l;
    document.querySelectorAll('.lvlBtn').forEach(function(b){
      var on = parseInt(b.getAttribute('data-lvl'), 10) === l;
      b.className = 'lvlBtn ' + (on ? 'segOn' : 'segOff');
    });
    renderChar(); compute();
  }
  function reset(){
    state.char = null; state.weapon = null; state.set = null; state.useFour = true;
    blankSlots();
    renderChar(); renderWeapon(); renderSet(); renderSlots(); compute();
  }

  /* ===== 事件 ===== */
  $('charCard').addEventListener('click', function(){
    $('charSearch').value = ''; charFilter = '全部'; renderCharFilters(); filterChars(); openModal('charModal');
    setTimeout(function(){ $('charSearch').focus(); }, 60);
  });
  $('weaponCard').addEventListener('click', function(){
    $('wpSearch').value = '';
    wpFilter = state.char ? (WTYPE[state.char.w] || '全部') : '全部';
    renderWpTypes(); filterWeapons(); openModal('weaponModal');
    setTimeout(function(){ $('wpSearch').focus(); }, 60);
  });
  $('setCard').addEventListener('click', function(){
    $('artSearch').value = ''; renderArtGrid(DATA.arts); openModal('artModal');
    setTimeout(function(){ $('artSearch').focus(); }, 60);
  });
  $('charSearch').addEventListener('input', filterChars);
  $('wpSearch').addEventListener('input', filterWeapons);
  $('artSearch').addEventListener('input', filterArts);
  $('resetBtn').addEventListener('click', reset);
  document.querySelectorAll('.lvlBtn').forEach(function(b){
    b.addEventListener('click', function(){ setLevel(parseInt(b.getAttribute('data-lvl'), 10)); });
  });
  document.querySelectorAll('[data-close]').forEach(function(el){
    el.addEventListener('click', function(){
      var m = el.closest('.modal');
      if(m) closeModal(m.id);
    });
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape'){ var id = anyOpen(); if(id) closeModal(id); }
  });

  /* ===== 初始化 ===== */
  var lastMob = stageMobile();
  window.addEventListener('resize', function(){
    var m = stageMobile();
    if(m !== lastMob){ lastMob = m; if(state.char) setStageBg(state.char); }
  });
  renderCharFilters();
  filterChars();
  renderWpTypes();
  filterWeapons();
  renderArtGrid(DATA.arts);
  setLevel(90);
  renderChar(); renderWeapon(); renderSet(); renderSlots(); compute();

  /* ===== 图鉴同步：先并入本地缓存，再绑定按钮并自动检查 ===== */
  loadSyncCache();
  renderCatalog();
  if(syncState.ts) paintSync('ok', '已同步 · ' + stampText(syncState.ts) + ' ｜ 当前共 ' + countsText());
  else paintSync('idle', '图鉴数据：内置版本 · ' + countsText() + ' · 可拉取最新图鉴');
  document.querySelectorAll('.syncbar .syncBtn').forEach(function(b){
    b.addEventListener('click', function(){ syncState.checked = true; runSync(); });
  });
  setTimeout(autoSyncCatalog, 2500);
})();
