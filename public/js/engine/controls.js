// SOCCER STARS 2027 - PRIME Cross-Platform Input Manager (SUPER POWER)
// Analógico Virtual 360° ultra-responsivo (Toque + Mouse + Teclado WASD/Setas sem conflito)
// + Botões Contextuais de ATAQUE e DEFESA + Finta, Chute Colocado, Dancinha e Rede 2P

(function (globalScope) {
  const THREE_REF = typeof THREE !== 'undefined' ? THREE : globalScope.THREE;

  class InputManager {
    constructor() {
      this.moveDir = new THREE_REF.Vector2(0, 0);
      this.isSprinting = false;
      this.sprintHeldButton = false;
      this.sprintToggle = false;
      this.joystickAutoSprint = false;
      this._sprintDownAt = 0;

      // Chute Normal & Colocado
      this.isChargingShot = false;
      this.shotPower = 0.0;
      this.shotReleased = false;
      this.finesseRequested = false;

      // Super Chute / Power Shot Prime
      this.isChargingPowerShot = false;
      this.powerShotCharge = 0.0;
      this.powerShotReleased = false;

      // Ações discretas (Ataque & Defesa & Extras)
      this.passRequested = false;
      this.throughRequested = false;
      this.dribbleRequested = false;
      this.skillRequested = false;
      this.danceRequested = false;
      this.divididaRequested = false;
      this.slideTackleRequested = false;
      this.switchRequested = false;
      this.pauseRequested = false;

      // Ações contínuas (seguradas)
      this.isProtecting = false;
      this.isPressuring = false;
      this.isIntercepting = false;

      this.keys = {};
      this.contextMode = 'attack'; // 'attack' | 'defense'

      // Joystick virtual (Toque + Mouse) com anel visível fixo para facilitar para crianças
      this.joystick = {
        active: false,
        pointerId: null,
        touchId: null,
        startX: 0,
        startY: 0,
        maxRadius: 56
      };

      if (typeof window !== 'undefined') {
        this.initKeyboard();
        this.initGamepad();
        if (typeof document !== 'undefined') {
          this.initVirtualJoystick();
          this.initContextualButtons();
        }
      }
    }

    setContextMode(mode) {
      if (this.contextMode === mode) return;
      this.contextMode = mode;
      if (mode === 'defense') {
        this.isChargingShot = false;
        this.isChargingPowerShot = false;
        this.isProtecting = false;
      } else {
        this.isPressuring = false;
        this.isIntercepting = false;
      }
    }

    initKeyboard() {
      window.addEventListener('keydown', (e) => {
        // Impede que botões HTML focados roubem Espaço/Enter/Setas
        if (typeof document !== 'undefined' && document.activeElement && document.activeElement.tagName === 'BUTTON') {
          document.activeElement.blur();
        }

        // Ignora atalhos se o usuário estiver digitando o nome no campo de texto
        if (typeof document !== 'undefined' && document.activeElement &&
            (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
          return;
        }

        this.keys[e.code] = true;

        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }

        if (e.repeat) return;

        if (e.code === 'Escape' || e.code === 'KeyP') { this.pauseRequested = true; return; }
        if (e.code === 'KeyQ') { this.switchRequested = true; return; }
        if (e.code === 'KeyF') { this.skillRequested = true; return; }
        if (e.code === 'KeyG') { this.danceRequested = true; return; }
        if (e.code === 'KeyB') { this.finesseRequested = true; return; }

        if (e.code === 'KeyE' || e.code === 'KeyC') {
          if (!this.isChargingPowerShot) {
            this.isChargingPowerShot = true;
            this.powerShotCharge = 0.25;
            if (window.AudioManager) window.AudioManager.playPowerShotCharge();
          }
          return;
        }

        if (e.code === 'Space' || e.code === 'KeyZ') {
          if (this.contextMode === 'attack') {
            if (!this.isChargingShot && !this.isChargingPowerShot) {
              this.isChargingShot = true;
              this.shotPower = 0.22;
            }
          } else {
            this.divididaRequested = true;
          }
          return;
        }

        if (e.code === 'KeyJ' || e.code === 'Enter') {
          if (this.contextMode === 'attack') this.passRequested = true;
          else this.isPressuring = true;
          return;
        }

        if (e.code === 'KeyL' || e.code === 'KeyU') {
          if (this.contextMode === 'attack') this.throughRequested = true;
          else this.isIntercepting = true;
          return;
        }

        if (e.code === 'KeyK' || e.code === 'KeyX') {
          if (this.contextMode === 'attack') this.dribbleRequested = true;
          else this.slideTackleRequested = true;
          return;
        }

        if (e.code === 'KeyH' || e.code === 'KeyV') {
          if (this.contextMode === 'attack') this.isProtecting = true;
          else this.divididaRequested = true;
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;

        if (e.code === 'KeyE' || e.code === 'KeyC') {
          if (this.isChargingPowerShot) {
            this.powerShotReleased = true;
            this.isChargingPowerShot = false;
          }
        }
        if (e.code === 'Space' || e.code === 'KeyZ') {
          if (this.isChargingShot) {
            this.shotReleased = true;
            this.isChargingShot = false;
          }
        }
        if (e.code === 'KeyJ' || e.code === 'Enter') this.isPressuring = false;
        if (e.code === 'KeyL' || e.code === 'KeyU') this.isIntercepting = false;
        if (e.code === 'KeyH' || e.code === 'KeyV') this.isProtecting = false;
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

    initVirtualJoystick() {
      const joyZone = document.getElementById('touch-joystick-zone');
      const joyThumb = document.getElementById('touch-joystick-thumb');
      const joyBase = document.getElementById('touch-joystick-base');
      const fixedPad = document.getElementById('joystick-fixed-pad');
      if (!joyZone) return;

      const updateStickVisual = (cx, cy) => {
        const dx = cx - this.joystick.startX;
        const dy = cy - this.joystick.startY;
        const dist = Math.hypot(dx, dy);
        const maxR = this.joystick.maxRadius;
        const angle = Math.atan2(dy, dx);
        const clampedDist = Math.min(dist, maxR);

        if (joyThumb) {
          joyThumb.style.left = (this.joystick.startX + Math.cos(angle) * clampedDist) + 'px';
          joyThumb.style.top = (this.joystick.startY + Math.sin(angle) * clampedDist) + 'px';
        }

        if (dist > 4) {
          this.moveDir.x = Math.cos(angle) * (clampedDist / maxR);
          this.moveDir.y = Math.sin(angle) * (clampedDist / maxR);
          // Empurrar o analógico até a borda externa (>= 78%) ativa corrida automática para facilitar Correr + Chutar/Passar!
          this.joystickAutoSprint = (clampedDist / maxR) >= 0.78;
        } else {
          this.moveDir.set(0, 0);
          this.joystickAutoSprint = false;
        }
      };

      const startStick = (clientX, clientY) => {
        const rect = joyZone.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        // Se tocou dentro do círculo fixo visível, usa o centro do círculo fixo como origem para facilitar!
        if (fixedPad) {
          const padRect = fixedPad.getBoundingClientRect();
          const padCenterX = (padRect.left + padRect.width / 2) - rect.left;
          const padCenterY = (padRect.top + padRect.height / 2) - rect.top;
          if (Math.hypot(x - padCenterX, y - padCenterY) <= 72) {
            this.joystick.startX = padCenterX;
            this.joystick.startY = padCenterY;
          } else {
            this.joystick.startX = x;
            this.joystick.startY = y;
          }
        } else {
          this.joystick.startX = x;
          this.joystick.startY = y;
        }

        if (joyBase) {
          joyBase.style.left = this.joystick.startX + 'px';
          joyBase.style.top = this.joystick.startY + 'px';
          joyBase.style.display = 'block';
        }
        if (joyThumb) {
          joyThumb.style.left = x + 'px';
          joyThumb.style.top = y + 'px';
          joyThumb.style.display = 'block';
        }
        updateStickVisual(x, y);
      };

      const resetStick = () => {
        this.joystick.active = false;
        this.joystick.pointerId = null;
        this.joystick.touchId = null;
        this.joystickAutoSprint = false;
        this.moveDir.set(0, 0);
        if (joyBase) joyBase.style.display = 'none';
        if (joyThumb) joyThumb.style.display = 'none';
      };

      // Suporte PointerEvent (Mouse + Toque moderno)
      joyZone.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
        try { joyZone.setPointerCapture(e.pointerId); } catch (err) {}
        this.joystick.active = true;
        this.joystick.pointerId = e.pointerId;
        startStick(e.clientX, e.clientY);
      });

      joyZone.addEventListener('pointermove', (e) => {
        if (!this.joystick.active || e.pointerId !== this.joystick.pointerId) return;
        e.preventDefault();
        const rect = joyZone.getBoundingClientRect();
        updateStickVisual(e.clientX - rect.left, e.clientY - rect.top);
      });

      joyZone.addEventListener('pointerup', (e) => {
        if (e.pointerId === this.joystick.pointerId) resetStick();
      });
      joyZone.addEventListener('pointercancel', (e) => {
        if (e.pointerId === this.joystick.pointerId) resetStick();
      });

      // Fallback explícito TouchEvent para navegadores Android antigos
      joyZone.addEventListener('touchstart', (e) => {
        if (this.joystick.active) return;
        e.preventDefault();
        const t = e.changedTouches[0];
        this.joystick.active = true;
        this.joystick.touchId = t.identifier;
        startStick(t.clientX, t.clientY);
      }, { passive: false });

      joyZone.addEventListener('touchmove', (e) => {
        if (!this.joystick.active || this.joystick.touchId === null) return;
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === this.joystick.touchId) {
            const rect = joyZone.getBoundingClientRect();
            updateStickVisual(e.changedTouches[i].clientX - rect.left, e.changedTouches[i].clientY - rect.top);
            break;
          }
        }
      }, { passive: false });

      joyZone.addEventListener('touchend', (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === this.joystick.touchId) { resetStick(); break; }
        }
      });
    }

    initContextualButtons() {
      // ATAQUE
      this.bindActionButton('btn-shoot',
        () => { this.isChargingShot = true; this.shotPower = 0.18; },
        () => { if (this.isChargingShot) { this.shotReleased = true; this.isChargingShot = false; } }
      );
      this.bindActionButton('btn-power-shot',
        () => {
          this.isChargingPowerShot = true;
          this.powerShotCharge = 0.25;
          if (window.AudioManager) window.AudioManager.playPowerShotCharge();
        },
        () => { if (this.isChargingPowerShot) { this.powerShotReleased = true; this.isChargingPowerShot = false; } }
      );
      this.bindActionButton('btn-finesse', () => { this.finesseRequested = true; });
      this.bindActionButton('btn-pass', () => { this.passRequested = true; });
      this.bindActionButton('btn-through', () => { this.throughRequested = true; });
      this.bindActionButton('btn-dribble', () => { this.dribbleRequested = true; });
      this.bindActionButton('btn-skill', () => { this.skillRequested = true; });
      this.bindActionButton('btn-dance', () => { this.danceRequested = true; });
      this.bindActionButton('btn-protect',
        () => { this.isProtecting = true; },
        () => { this.isProtecting = false; }
      );
      this.bindActionButton('btn-sprint',
        () => {
          this.sprintHeldButton = true;
          this._sprintDownAt = performance.now();
        },
        () => {
          this.sprintHeldButton = false;
          // Toque rápido (< 260ms) fixa/desfixa Turbo para permitir Correr + Chutar com 1 polegar; segurar funciona normal!
          if (performance.now() - this._sprintDownAt < 260) {
            this.sprintToggle = !this.sprintToggle;
          } else {
            this.sprintToggle = false;
          }
        }
      );

      // DEFESA
      this.bindActionButton('btn-dividida', () => { this.divididaRequested = true; });
      this.bindActionButton('btn-slide-tackle', () => { this.slideTackleRequested = true; });
      this.bindActionButton('btn-pressure',
        () => { this.isPressuring = true; },
        () => { this.isPressuring = false; }
      );
      this.bindActionButton('btn-intercept',
        () => { this.isIntercepting = true; },
        () => { this.isIntercepting = false; }
      );
      this.bindActionButton('btn-switch-def', () => { this.switchRequested = true; });
      this.bindActionButton('btn-sprint-def',
        () => {
          this.sprintHeldButton = true;
          this._sprintDownAt = performance.now();
        },
        () => {
          this.sprintHeldButton = false;
          if (performance.now() - this._sprintDownAt < 260) {
            this.sprintToggle = !this.sprintToggle;
          } else {
            this.sprintToggle = false;
          }
        }
      );
      this.bindActionButton('btn-switch', () => { this.switchRequested = true; });
    }

    bindActionButton(id, onStart, onEnd) {
      const el = document.getElementById(id);
      if (!el) return;
      let activePtrId = null;

      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.blur();
        activePtrId = e.pointerId;
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
        el.classList.add('active');
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try { navigator.vibrate(14); } catch (err) {}
        }
        if (onStart) onStart();
      });

      const release = (e) => {
        if (activePtrId !== null && e.pointerId !== undefined && e.pointerId !== activePtrId) return;
        e.preventDefault();
        activePtrId = null;
        try { if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch (err) {}
        el.classList.remove('active');
        if (onEnd) onEnd();
      };

      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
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
      } else if (!this.joystick.active) {
        this.moveDir.set(0, 0);
      }

      this.isSprinting = !!(
        this.keys['ShiftLeft'] ||
        this.keys['ShiftRight'] ||
        this.sprintHeldButton ||
        this.sprintToggle ||
        this.joystickAutoSprint
      );

      if (typeof document !== 'undefined') {
        const sbA = document.getElementById('btn-sprint');
        const sbD = document.getElementById('btn-sprint-def');
        if (sbA) sbA.classList.toggle('sprint-locked', this.sprintToggle || this.joystickAutoSprint);
        if (sbD) sbD.classList.toggle('sprint-locked', this.sprintToggle || this.joystickAutoSprint);
      }

      // Gamepad API
      if (typeof navigator !== 'undefined' && navigator.getGamepads) {
        const gamepads = navigator.getGamepads() || [];
        if (gamepads[0]) {
          const gp = gamepads[0];
          const axX = gp.axes[0];
          const axY = gp.axes[1];
          if (Math.hypot(axX, axY) > 0.18) {
            this.moveDir.x = axX;
            this.moveDir.y = axY;
          }
          if (gp.buttons[7] && gp.buttons[7].pressed) this.isSprinting = true;
        }
      }

      // Acumula força do chute (independente de DOM)
      if (this.isChargingPowerShot) {
        this.powerShotCharge = Math.min(1.0, this.powerShotCharge + dt * 1.8);
      } else if (this.isChargingShot) {
        this.shotPower = Math.min(1.0, this.shotPower + dt * 1.45);
      }

      if (typeof document !== 'undefined') {
        const powerBar = document.getElementById('shot-power-fill');
        const powerContainer = document.getElementById('shot-power-container');

        if (this.isChargingPowerShot) {
          if (powerBar) {
            powerBar.style.width = (this.powerShotCharge * 100) + '%';
            powerBar.style.background = 'linear-gradient(90deg, #f59e0b, #ef4444, #a855f7)';
            if (powerContainer) powerContainer.style.opacity = '1';
          }
        } else if (this.isChargingShot) {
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

    consumeFinesse() { if (this.finesseRequested) { this.finesseRequested = false; return true; } return false; }
    consumePass() { if (this.passRequested) { this.passRequested = false; return true; } return false; }
    consumeThrough() { if (this.throughRequested) { this.throughRequested = false; return true; } return false; }
    consumeDribble() { if (this.dribbleRequested) { this.dribbleRequested = false; return true; } return false; }
    consumeSkill() { if (this.skillRequested) { this.skillRequested = false; return true; } return false; }
    consumeDance() { if (this.danceRequested) { this.danceRequested = false; return true; } return false; }
    consumeDividida() { if (this.divididaRequested) { this.divididaRequested = false; return true; } return false; }
    consumeSlideTackle() { if (this.slideTackleRequested) { this.slideTackleRequested = false; return true; } return false; }
    consumeSwitch() { if (this.switchRequested) { this.switchRequested = false; return true; } return false; }
    consumePause() { if (this.pauseRequested) { this.pauseRequested = false; return true; } return false; }
  }

  if (typeof window !== 'undefined') window.InputManager = InputManager;
  if (typeof module !== 'undefined' && module.exports) module.exports = InputManager;
})(typeof window !== 'undefined' ? window : globalThis);
