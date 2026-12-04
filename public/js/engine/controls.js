// WORLD FOOTBALL 27 - PRIME Cross-Platform Input Manager
// Analógico Virtual 360° + Botões Contextuais de ATAQUE e DEFESA sobrepostos ao campo
// Suporte unificado a Toque (Android/Tablet), Mouse, Teclado (sem conflito de teclas) e Gamepad

(function (globalScope) {
  const THREE_REF = typeof THREE !== 'undefined' ? THREE : globalScope.THREE;

  class InputManager {
    constructor() {
      this.moveDir = new THREE_REF.Vector2(0, 0);
      this.isSprinting = false;
      this.sprintHeldButton = false;

      // Chute Normal
      this.isChargingShot = false;
      this.shotPower = 0.0;
      this.shotReleased = false;

      // Super Chute / Power Shot Prime
      this.isChargingPowerShot = false;
      this.powerShotCharge = 0.0;
      this.powerShotReleased = false;

      // Ações discretas (Ataque & Defesa)
      this.passRequested = false;
      this.throughRequested = false;
      this.dribbleRequested = false;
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

      // Joystick virtual (Touch + Mouse pointer)
      this.joystick = {
        active: false,
        pointerId: null,
        startX: 0,
        startY: 0,
        maxRadius: 56
      };

      if (typeof window !== 'undefined') {
        this.initKeyboard();
        this.initGamepad();
        if (typeof document !== 'undefined') {
          this.initPointerJoystick();
          this.initContextualButtons();
        }
      }
    }

    setContextMode(mode) {
      if (this.contextMode === mode) return;
      this.contextMode = mode;
      // Reseta ações contextuais presas ao trocar de posse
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
        if (e.repeat) return; // Evita múltiplos disparos por um único toque
        this.keys[e.code] = true;

        // Pausa
        if (e.code === 'Escape' || e.code === 'KeyP') {
          this.pauseRequested = true;
          return;
        }

        // Trocar de Jogador
        if (e.code === 'KeyQ') {
          this.switchRequested = true;
          return;
        }

        // Super Chute Power (E ou C)
        if (e.code === 'KeyE' || e.code === 'KeyC') {
          if (!this.isChargingPowerShot) {
            this.isChargingPowerShot = true;
            this.powerShotCharge = 0.25;
            if (window.AudioManager) window.AudioManager.playPowerShotCharge();
          }
          return;
        }

        // Espaço: CHUTE (no ataque) ou DIVIDIDA (na defesa)
        if (e.code === 'Space') {
          e.preventDefault();
          if (this.contextMode === 'attack') {
            if (!this.isChargingShot && !this.isChargingPowerShot) {
              this.isChargingShot = true;
              this.shotPower = 0.15;
            }
          } else {
            this.divididaRequested = true;
          }
          return;
        }

        // J ou Enter: PASSE (ataque) ou PRESSÃO (defesa)
        if (e.code === 'KeyJ' || e.code === 'Enter') {
          if (this.contextMode === 'attack') {
            this.passRequested = true;
          } else {
            this.isPressuring = true;
          }
          return;
        }

        // L ou U: LANÇAMENTO (ataque) ou INTERCEPTAR (defesa)
        if (e.code === 'KeyL' || e.code === 'KeyU') {
          if (this.contextMode === 'attack') {
            this.throughRequested = true;
          } else {
            this.isIntercepting = true;
          }
          return;
        }

        // K ou X: DRIBLE (ataque) ou CARRINHO (defesa)
        if (e.code === 'KeyK' || e.code === 'KeyX') {
          if (this.contextMode === 'attack') {
            this.dribbleRequested = true;
          } else {
            this.slideTackleRequested = true;
          }
          return;
        }

        // H ou V: PROTEGER BOLA (ataque) ou DIVIDIDA direta (defesa)
        if (e.code === 'KeyH' || e.code === 'KeyV') {
          if (this.contextMode === 'attack') {
            this.isProtecting = true;
          } else {
            this.divididaRequested = true;
          }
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

        if (e.code === 'Space') {
          if (this.isChargingShot) {
            this.shotReleased = true;
            this.isChargingShot = false;
          }
        }

        if (e.code === 'KeyJ' || e.code === 'Enter') {
          this.isPressuring = false;
        }

        if (e.code === 'KeyL' || e.code === 'KeyU') {
          this.isIntercepting = false;
        }

        if (e.code === 'KeyH' || e.code === 'KeyV') {
          this.isProtecting = false;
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

    initPointerJoystick() {
      const joyZone = document.getElementById('touch-joystick-zone');
      const joyThumb = document.getElementById('touch-joystick-thumb');
      const joyBase = document.getElementById('touch-joystick-base');
      if (!joyZone) return;

      joyZone.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        joyZone.setPointerCapture(e.pointerId);
        this.joystick.active = true;
        this.joystick.pointerId = e.pointerId;

        const rect = joyZone.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.joystick.startX = x;
        this.joystick.startY = y;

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
      });

      joyZone.addEventListener('pointermove', (e) => {
        if (!this.joystick.active || e.pointerId !== this.joystick.pointerId) return;
        e.preventDefault();

        const rect = joyZone.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;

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
        } else {
          this.moveDir.set(0, 0);
        }
      });

      const endPointer = (e) => {
        if (e.pointerId !== this.joystick.pointerId) return;
        this.joystick.active = false;
        this.joystick.pointerId = null;
        this.moveDir.set(0, 0);
        if (joyBase) joyBase.style.display = 'none';
        if (joyThumb) joyThumb.style.display = 'none';
      };

      joyZone.addEventListener('pointerup', endPointer);
      joyZone.addEventListener('pointercancel', endPointer);
    }

    initContextualButtons() {
      // --- BOTÕES DE ATAQUE ---
      this.bindActionButton('btn-shoot',
        () => { this.isChargingShot = true; this.shotPower = 0.15; },
        () => {
          if (this.isChargingShot) {
            this.shotReleased = true;
            this.isChargingShot = false;
          }
        }
      );

      this.bindActionButton('btn-power-shot',
        () => {
          this.isChargingPowerShot = true;
          this.powerShotCharge = 0.25;
          if (window.AudioManager) window.AudioManager.playPowerShotCharge();
        },
        () => {
          if (this.isChargingPowerShot) {
            this.powerShotReleased = true;
            this.isChargingPowerShot = false;
          }
        }
      );

      this.bindActionButton('btn-pass', () => { this.passRequested = true; });
      this.bindActionButton('btn-through', () => { this.throughRequested = true; });
      this.bindActionButton('btn-dribble', () => { this.dribbleRequested = true; });
      this.bindActionButton('btn-protect',
        () => { this.isProtecting = true; },
        () => { this.isProtecting = false; }
      );
      this.bindActionButton('btn-sprint',
        () => { this.sprintHeldButton = true; },
        () => { this.sprintHeldButton = false; }
      );

      // --- BOTÕES DE DEFESA ---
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
        () => { this.sprintHeldButton = true; },
        () => { this.sprintHeldButton = false; }
      );

      // Troca rápida compartilhada (canto esquerdo ou atalho)
      this.bindActionButton('btn-switch', () => { this.switchRequested = true; });
    }

    bindActionButton(id, onStart, onEnd) {
      const el = document.getElementById(id);
      if (!el) return;

      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.classList.add('active');
        if (onStart) onStart();
      });

      const release = (e) => {
        e.preventDefault();
        el.classList.remove('active');
        if (onEnd) onEnd();
      };

      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('pointerleave', (e) => {
        if (el.classList.contains('active')) release(e);
      });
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

      this.isSprinting = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.sprintHeldButton);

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

          const lb = gp.buttons[4] && gp.buttons[4].pressed;
          const rb = gp.buttons[5] && gp.buttons[5].pressed;
          const btnX = gp.buttons[2] && gp.buttons[2].pressed;

          if (lb && rb && btnX) {
            if (!this.isChargingPowerShot) {
              this.isChargingPowerShot = true;
              this.powerShotCharge = 0.25;
              if (window.AudioManager) window.AudioManager.playPowerShotCharge();
            }
          } else if (this.isChargingPowerShot) {
            this.powerShotReleased = true;
            this.isChargingPowerShot = false;
          } else if (btnX) {
            if (this.contextMode === 'attack') {
              if (!this.isChargingShot) {
                this.isChargingShot = true;
                this.shotPower = 0.15;
              }
            } else {
              this.divididaRequested = true;
            }
          } else if (this.isChargingShot) {
            this.shotReleased = true;
            this.isChargingShot = false;
          }

          if (gp.buttons[0] && gp.buttons[0].pressed) {
            if (this.contextMode === 'attack') this.passRequested = true;
            else this.isPressuring = true;
          }
          if (gp.buttons[3] && gp.buttons[3].pressed) {
            if (this.contextMode === 'attack') this.throughRequested = true;
            else this.isIntercepting = true;
          }
          if (gp.buttons[1] && gp.buttons[1].pressed) {
            if (this.contextMode === 'attack') this.dribbleRequested = true;
            else this.slideTackleRequested = true;
          }
          if (lb && !rb) this.switchRequested = true;
        }
      }

      // Acumula força do chute (independente de DOM)
      if (this.isChargingPowerShot) {
        this.powerShotCharge = Math.min(1.0, this.powerShotCharge + dt * 1.8);
      } else if (this.isChargingShot) {
        this.shotPower = Math.min(1.0, this.shotPower + dt * 1.45);
      }

      // Atualiza Barra de Força visual no HUD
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

    consumeDribble() {
      if (this.dribbleRequested) {
        this.dribbleRequested = false;
        return true;
      }
      return false;
    }

    consumeDividida() {
      if (this.divididaRequested) {
        this.divididaRequested = false;
        return true;
      }
      return false;
    }

    consumeSlideTackle() {
      if (this.slideTackleRequested) {
        this.slideTackleRequested = false;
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

    consumePause() {
      if (this.pauseRequested) {
        this.pauseRequested = false;
        return true;
      }
      return false;
    }
  }

  if (typeof window !== 'undefined') window.InputManager = InputManager;
  if (typeof module !== 'undefined' && module.exports) module.exports = InputManager;
})(typeof window !== 'undefined' ? window : globalThis);
