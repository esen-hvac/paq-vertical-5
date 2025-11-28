const MQTT_BROKER = 'wss://39833c887da946b98b908a271cab3a25.s1.eu.hivemq.cloud:8884/mqtt';
const MQTT_USER = 'control';
const MQTT_PASS = 'Aice2025';

const TOPICS = {
  tempIny:      'packageUnit5Ton_1/monitoring/tempIny',
  tempRet:      'packageUnit5Ton_1/monitoring/tempRet',
  humeRet:      'packageUnit5Ton_1/monitoring/humeRet',
  tempExt:      'packageUnit5Ton_1/monitoring/tempExt',
  humeExt:      'packageUnit5Ton_1/monitoring/humeExt',
  APComp:       'packageUnit5Ton_1/monitoring/APComp',
  damperExt:    'packageUnit5Ton_1/monitoring/damperExt',
  ventilador:   'packageUnit5Ton_1/monitoring/ventilador',
  compresor:    'packageUnit5Ton_1/monitoring/compresor',
  motorCond:    'packageUnit5Ton_1/monitoring/motorCond',
  resistencia:  'packageUnit5Ton_1/monitoring/resistencia',
  onOff:        'packageUnit5Ton_1/control/onOff',
  reset:        'packageUnit5Ton_1/control/reset',
  modoControl:  'packageUnit5Ton_1/control/modoControl',
  spTemp:       'packageUnit5Ton_1/control/spTemp',
  gasYFuego:    'packageUnit5Ton_1/monitoring/gasYFuego',
  fallaEnergia: 'packageUnit5Ton_1/monitoring/fallaEnergia',
  flujoAire:    'packageUnit5Ton_1/monitoring/flujoAire'
};

let setpoint = 22.0;
let currentMode = 1;
const alarms = { fire: false, power: false, flow: false };

const modeNames = {1:'Cooling',2:'Free Cooling',3:'Heating',4:'Emergencia',5:'Mixto'};
const modeColors = {1:'#00BFFF',2:'#32CD32',3:'#FF8C00',4:'#DC143C',5:'#9932CC'};
let lastMessageTime = Date.now();

function updateAlarmDisplay() {
  document.getElementById('alarm-fire').style.display   = alarms.fire   ? 'flex' : 'none';
  document.getElementById('alarm-power').style.display  = alarms.power  ? 'flex' : 'none';
  document.getElementById('alarm-flow').style.display   = alarms.flow   ? 'flex' : 'none';
}

function publishSetpoint(force = false) {
  const s = setpoint.toFixed(1);
  document.getElementById('sp-value').textContent = s;
  document.getElementById('val-setpoint').textContent = s + ' °C';
  if (force || document.getElementById('sp-value').dataset.lastSent !== s) {
    client.publish(TOPICS.spTemp, s, { retain: true });
    document.getElementById('sp-value').dataset.lastSent = s;
  }
}

function updateModeDisplay() {
  document.getElementById('modeNum').textContent = currentMode;
  document.getElementById('modeText').textContent = modeNames[currentMode];
  const btn = document.getElementById('cycleBtn');
  btn.style.borderColor = btn.style.color = modeColors[currentMode];
  btn.classList.add('mode-changed');
  setTimeout(() => btn.classList.remove('mode-changed'), 600);
}

const client = mqtt.connect(MQTT_BROKER, {
  username: MQTT_USER,
  password: MQTT_PASS,
  clientId: 'web_' + Math.random().toString(16).substr(2,8)
});

client.on('connect', () => {
  console.log('Conectado al broker');
  client.subscribe('packageUnit5Ton_1/#');
  setupSetpointButtons();
  updateModeDisplay();
  updateAlarmDisplay();
});

client.on('message', () => lastMessageTime = Date.now());

setInterval(() => {
  const diff = Math.floor((Date.now() - lastMessageTime) / 1000);
  const dot = document.getElementById('conn-dot');
  const text = document.getElementById('conn-text');
  if (diff < 15) {
    dot.className = 'conn-dot online';
    text.textContent = diff <= 1 ? 'Conectado' : `hace ${diff}s`;
  } else if (diff < 60) {
    dot.className = 'conn-dot warning';
    text.textContent = `hace ${diff}s`;
  } else {
    dot.className = 'conn-dot offline';
    const min = Math.floor(diff / 60);
    text.textContent = min < 60 ? `hace ${min} min` : 'Desconectado';
  }
}, 1000);

function animate(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove('anim');
    void el.offsetWidth;
    el.classList.add('anim');
  }
}

client.on('message', (topic, payload) => {
  const msg = payload.toString().trim();
  const set = (id, txt) => {
    const el = document.getElementById(id);
    if (el && el.textContent !== txt) {
      el.textContent = txt;
      animate(id);
    }
  };

  // SENSORS
  if (topic === TOPICS.tempRet)     set('val-tempRet', parseFloat(msg).toFixed(1) + ' °C');
  if (topic === TOPICS.tempIny)     set('val-tempIny', parseFloat(msg).toFixed(1) + ' °C');
  if (topic === TOPICS.humeRet)     set('val-humeRet', parseFloat(msg).toFixed(0) + ' %');
  if (topic === TOPICS.tempExt)     set('val-tempExt', parseFloat(msg).toFixed(1) + ' °C');
  if (topic === TOPICS.humeExt)     set('val-humeExt', parseFloat(msg).toFixed(0) + ' %');
  if (topic === TOPICS.APComp)      set('val-APComp', parseFloat(msg).toFixed(1) + ' PSI');
  if (topic === TOPICS.damperExt)   set('val-damperExt', parseFloat(msg).toFixed(0) + ' %');

  // ACTUATORS
  if (topic === TOPICS.ventilador) {
    const on = ['true','1'].includes(msg);
    set('val-ventilador', on ? 'ON' : 'OFF');
    document.getElementById('val-ventilador').classList.toggle('on', on);
    document.getElementById('fan1').className = on ? 'fan-spin on' : 'fan-spin off';
  }
  if (topic === TOPICS.compresor) {
    const on = ['true','1'].includes(msg);
    set('val-compresor', on ? 'ON' : 'OFF');
    document.getElementById('val-compresor').classList.toggle('on', on);
    document.getElementById('comp1').className = on ? 'comp-square on' : 'comp-square off';
  }
  if (topic === TOPICS.motorCond) {
    const on = ['true','1'].includes(msg);
    set('val-motorCond', on ? 'ON' : 'OFF');
    document.getElementById('val-motorCond').classList.toggle('on', on);
  }
  if (topic === TOPICS.resistencia) {
    const on = ['true','1'].includes(msg);
    set('val-resistencia', on ? 'ON' : 'OFF');
    document.getElementById('val-resistencia').classList.toggle('on', on);
  }

  if (topic === TOPICS.onOff) {
    const on = ['true','1'].includes(msg);
    document.getElementById('system-label').textContent = on ? 'Encendido' : 'Apagado';
    document.getElementById('system-led').classList.toggle('on', on);
    document.getElementById('startStopBtn').dataset.state = on ? '1' : '0';
    document.querySelector('#startStopBtn .text').textContent = on ? 'Parar' : 'Arrancar';
  }

  if (topic === TOPICS.spTemp && msg !== '') {
    const v = parseFloat(msg);
    if (!isNaN(v) && v >= 15 && v <= 35) {
      setpoint = Math.round(v);
      document.getElementById('sp-value').textContent = setpoint.toFixed(1);
      document.getElementById('val-setpoint').textContent = setpoint.toFixed(1) + ' °C';
      document.getElementById('sp-value').dataset.lastSent = setpoint.toFixed(1);
    }
  }

  if (topic === TOPICS.modoControl && msg !== '') {
    const m = parseInt(msg);
    if (m >= 1 && m <= 5) {
      currentMode = m;
      updateModeDisplay();
    }
  }

  // ALARMS
  if (topic === TOPICS.gasYFuego)     { alarms.fire   = (msg === '1' || msg === 'true'); updateAlarmDisplay(); }
  if (topic === TOPICS.fallaEnergia)  { alarms.power  = (msg === '1' || msg === 'true'); updateAlarmDisplay(); }
  if (topic === TOPICS.flujoAire)     { alarms.flow   = (msg === '1' || msg === 'true'); updateAlarmDisplay(); }
});

// SETPOINT BUTTONS 
function setupSetpointButtons() {
  document.getElementById('sp-plus').onclick = () => {
    if (setpoint < 25) { setpoint = Math.min(25, setpoint + 1); publishSetpoint(true); }
  };
  document.getElementById('sp-minus').onclick = () => {
    if (setpoint > 20) { setpoint = Math.max(20, setpoint - 1); publishSetpoint(true); }
  };
}

document.getElementById('startStopBtn').onclick = () => {
  const on = document.getElementById('startStopBtn').dataset.state === '1';
  if (confirm(on ? '¿Apagar el equipo?' : '¿Encender el equipo?'))
    client.publish(TOPICS.onOff, on ? 'false' : 'true', { retain: true });
};

document.getElementById('resetBtn').onclick = () => {
  if (confirm('¿Resetear todas las alarmas?')) {
    const b = document.getElementById('resetBtn');
    const t = b.innerHTML;
    b.innerHTML = 'Reset...'; b.disabled = true;
    client.publish(TOPICS.reset, 'true');
    setTimeout(() => { b.innerHTML = t; b.disabled = false; }, 2000);
  }
};

document.getElementById('cycleBtn').onclick = () => {
  let next = currentMode + 1; if (next > 5) next = 1;
  if (confirm(`¿Cambiar a ${modeNames[next]}?`)) {
    currentMode = next;
    updateModeDisplay();
    client.publish(TOPICS.modoControl, currentMode.toString(), { retain: true });
  }
};

setupSetpointButtons();
updateModeDisplay();
updateAlarmDisplay();