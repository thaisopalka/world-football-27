// WORLD FOOTBALL 27 - PRIME Input Manager
// Suporte a Teclado PC, Gamepad e Touch Mobile com Botão Especial de SUPER CHUTE (POWER SHOT)

class InputManager {
  constructor() {
    this.moveDir = new THREE.Vector2(0, 0);
    this.isSprinting = false;

    // Chute Normal
    this.isChargingShot = false;
    this.shotPower = 0.0;
    this.shotReleased = false;

    // Super Chute / Power Shot Prime
    this.isChargingPowerShot = false;
    this.powerShotCharge = 0.0;
    this.powerShotReleased = false;

    this.passRequested = false;
    this.throughRequested = false;
    this.tackleRequested = false;
    this.switchRequested = false;
    this.pauseRequested = false;

    this.keys = {};

    this.touchJoystick = {
      active: false,
      touchId: null,
      startX: 0,
      startY: 0,
      currX: 0,
      currY: 0,
      maxRadius: 55
    };

    this.initKeyboard();
    this.initGamepad();
    this.initTouch();
  }

  initKeyboard() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;

      // Super Chute (Tecla E ou C)
      if ((e.code === 'KeyE' || e.code === 'KeyC') && !this.isChargingPowerShot) {
        this.isChargingPowerShot = true;
        this.powerShotCharge = 0.2;
        if (window.AudioManager) window.AudioManager.playPowerShotCharge();
      }

      // Chute Normal (Tecla D ou Espaço)
      if ((e.code === 'KeyD' || e.code === 'Space') && !this.isChargingShot && !this.isChargingPowerShot) {
        this.isChargingShot = true;
        this.shotPower = 0.1;
      }

      if (e.code === 'KeyS' || e.code === 'Enter') {
        this.passRequested = true;
      }

      if (e.code === 'KeyW') {
        this.throughRequested = true;
      }

      if (e.code === 'KeyA') {
        this.tackleRequested = true;
      }

      if (e.code === 'KeyQ') {
        this.switchRequested = true;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        this.pauseRequested = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;

      // Dispara Super Chute
      if (e.code === 'KeyE' || e.code === 'KeyC') {
        this.powerShotReleased = true;
        this.isChargingPowerShot = false;
      }

      // Dispara Chute Normal
      if (e.code === 'KeyD' || e.code === 'Space') {
        this.shotReleased = true;
        this.isChargingShot = false;
      }
    });
  }

  initGamepad() {
    window.addEventListener('gamepadconnected', (e) => {
      const toast = document.getElementById('gamepad-toast');
      if (toast) {
        toast.textContent = '🎮 Controle Conectado: ' + e.gamepad.id.split(' ')[0];
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3500);
      }
    });
  }

  initTouch() {
    const joyZone = document.getElementById('touch-joystick-zone');
    const joyThumb = document.getElementById('touch-joystick-thumb');
    const joyBase = document.getElementById('touch-joystick-base');

    if (!joyZone) return;

    joyZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const touch = e.changedTouches[0];
      this.touchJoystick.active = true;
      this.touchJoystick.touchId = touch.identifier;

      const rect = joyZone.getBoundingClientRect();
      const x = touch.clientX - rect.left;
      const y = touch.clientY - rect.top;

      this.touchJoystick.startX = x;
      this.touchJoystick.startY = y;
      this.touchJoystick.currX = x;
      this.touchJoystick.currY = y;

      if (joyBase) {
        joyBase.style.left = x + 'px';
        joyBase.style.top = y + 'px';
        joyBase.style.display = 'block';
      }
      if (joyThumb) {
        joyThumb.style.left = x + 'px';
        joyThumb.style.top = y + 'px';
        joyThumb.style.display = 'block';
      }
    }, { passive: false });

    joyZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (!this.touchJoystick.active) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (touch.identifier === this.touchJoystick.touchId) {
          const rect = joyZone.getBoundingClientRect();
          const cx = touch.clientX - rect.left;
          const cy = touch.clientY - rect.top;

          const dx = cx - this.touchJoystick.startX;
          const dy = cy - this.touchJoystick.startY;
          const dist = Math.hypot(dx, dy);
          const maxR = this.touchJoystick.maxRadius;

          const angle = Math.atan2(dy, dx);
          const clampedDist = Math.min(dist, maxR);

          const thumbX = this.touchJoystick.startX + Math.cos(angle) * clampedDist;
          const thumbY = this.touchJoystick.startY + Math.sin(angle) * clampedDist;

          if (joyThumb) {
            joyThumb.style.left = thumbX + 'px';
            joyThumb.style.top = thumbY + 'px';
          }

          this.moveDir.x = (Math.cos(angle) * (clampedDist / maxR));
          this.moveDir.y = (Math.sin(angle) * (clampedDist / maxR));
          break;
        }
      }
    }, { passive: false });

    const endTouch = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.touchJoystick.touchId) {
          this.touchJoystick.active = false;
          this.touchJoystick.touchId = null;
          this.moveDir.set(0, 0);
          if (joyBase) joyBase.style.display = 'none';
          if (joyThumb) joyThumb.style.display = 'none';
          break;
        }
      }
    };

    joyZone.addEventListener('touchend', endTouch);
    joyZone.addEventListener('touchcancel', endTouch);

    // Botões de Ação Touch
    this.bindTouchButton('btn-shoot',
      () => { this.isChargingShot = true; this.shotPower = 0.1; },
      () => { this.shotReleased = true; this.isChargingShot = false; }
    );

    // Botão Super Chute Power Touch
    this.bindTouchButton('btn-power-shot',
      () => {
        this.isChargingPowerShot = true;
        this.powerShotCharge = 0.2;
        if (window.AudioManager) window.AudioManager.playPowerShotCharge();
      },
      () => {
        this.powerShotReleased = true;
        this.isChargingPowerShot = false;
      }
    );

    this.bindTouchButton('btn-pass', () => { this.passRequested = true; });
    this.bindTouchButton('btn-through', () => { this.throughRequested = true; });
    this.bindTouchButton('btn-sprint',
      () => { this.isSprinting = true; },
      () => { this.isSprinting = false; }
    );
    this.bindTouchButton('btn-tackle', () => { this.tackleRequested = true; });
    this.bindTouchButton('btn-switch', () => { this.switchRequested = true; });
  }

  bindTouchButton(id, onStart, onEnd) {
    const el = document.getElementById(id);
    if (!el) return;

    el.addEventListener('touchstart', (e) => {
      e.preventDefault();
      el.classList.add('active');
      if (onStart) onStart();
    }, { passive: false });

    el.addEventListener('touchend', (e) => {
      e.preventDefault();
      el.classList.remove('active');
      if (onEnd) onEnd();
    }, { passive: false });
  }

  update(dt) {
    let kx = 0;
    let kz = 0;

    if (this.keys['KeyW'] || this.keys['ArrowUp']) kz -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) kz += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) kx -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) kx += 1;

    if (kx !== 0 || kz !== 0) {
      const len = Math.hypot(kx, kz);
      this.moveDir.x = kx / len;
      this.moveDir.y = kz / len;
    } else if (!this.touchJoystick.active) {
      this.moveDir.set(0, 0);
    }

    this.isSprinting = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.isSprinting);

    // Gamepad
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    if (gamepads && gamepads[0]) {
      const gp = gamepads[0];
      const axX = gp.axes[0];
      const axY = gp.axes[1];
      if (Math.hypot(axX, axY) > 0.18) {
        this.moveDir.x = axX;
        this.moveDir.y = axY;
      }

      if (gp.buttons[7] && gp.buttons[7].pressed) {
        this.isSprinting = true;
      }

      // LB + RB + X = Super Chute
      const lbPressed = gp.buttons[4] && gp.buttons[4].pressed;
      const rbPressed = gp.buttons[5] && gp.buttons[5].pressed;
      const xPressed = gp.buttons[2] && gp.buttons[2].pressed;

      if (lbPressed && rbPressed && xPressed) {
        if (!this.isChargingPowerShot) {
          this.isChargingPowerShot = true;
          this.powerShotCharge = 0.2;
          if (window.AudioManager) window.AudioManager.playPowerShotCharge();
        }
      } else if (this.isChargingPowerShot) {
        this.powerShotReleased = true;
        this.isChargingPowerShot = false;
      } else if (xPressed) {
        if (!this.isChargingShot) {
          this.isChargingShot = true;
          this.shotPower = 0.1;
        }
      } else if (this.isChargingShot) {
        this.shotReleased = true;
        this.isChargingShot = false;
      }

      if (gp.buttons[0] && gp.buttons[0].pressed) this.passRequested = true;
      if (gp.buttons[3] && gp.buttons[3].pressed) this.throughRequested = true;
      if (gp.buttons[1] && gp.buttons[1].pressed) this.tackleRequested = true;
      if (lbPressed && !rbPressed) this.switchRequested = true;
    }

    // Atualiza Barra de Força do Chute
    const powerBar = document.getElementById('shot-power-fill');
    const powerContainer = document.getElementById('shot-power-container');

    if (this.isChargingPowerShot) {
      this.powerShotCharge = Math.min(1.0, this.powerShotCharge + dt * 1.8);
      if (powerBar) {
        powerBar.style.width = (this.powerShotCharge * 100) + '%';
        powerBar.style.background = 'linear-gradient(90deg, #f59e0b, #ef4444, #a855f7)';
        if (powerContainer) powerContainer.style.opacity = '1';
      }
    } else if (this.isChargingShot) {
      this.shotPower = Math.min(1.0, this.shotPower + dt * 1.55);
      if (powerBar) {
        powerBar.style.width = (this.shotPower * 100) + '%';
        powerBar.style.background = 'linear-gradient(90deg, #10b981, #facc15, #ef4444)';
        if (powerContainer) powerContainer.style.opacity = '1';
      }
    } else {
      if (powerBar && !this.shotReleased && !this.powerShotReleased) {
        powerBar.style.width = '0%';
        if (powerContainer) powerContainer.style.opacity = '0';
      }
    }
  }

  consumeShot() {
    if (this.shotReleased) {
      this.shotReleased = false;
      const power = this.shotPower;
      this.shotPower = 0;
      return power;
    }
    return 0;
  }

  consumePowerShot() {
    if (this.powerShotReleased) {
      this.powerShotReleased = false;
      const power = Math.max(0.7, this.powerShotCharge);
      this.powerShotCharge = 0;
      return power;
    }
    return 0;
  }

  consumePass() {
    if (this.passRequested) {
      this.passRequested = false;
      return true;
    }
    return false;
  }

  consumeThrough() {
    if (this.throughRequested) {
      this.throughRequested = false;
      return true;
    }
    return false;
  }

  consumeTackle() {
    if (this.tackleRequested) {
      this.tackleRequested = false;
      return true;
    }
    return false;
  }

  consumeSwitch() {
    if (this.switchRequested) {
      this.switchRequested = false;
      return true;
    }
    return false;
  }
}

window.InputManager = InputManager;
