import { useEffect, useState } from 'react';
import { Bluetooth, RotateCcw, X } from 'lucide-react';
import {
  type ConnectedGamepadInfo,
  type CustomGamepadMap,
  findFirstActiveBinding,
  formatBindingLabel,
  type GamepadPortAssignment,
  type GamepadPortAssignmentMap,
  type GamepadPresetId,
  type RetroPadButton,
  scanConnectedGamepads,
} from '../lib/gamepadManager';

interface Props {
  preset: GamepadPresetId;
  customMap: CustomGamepadMap;
  analogToDpad: boolean;
  portAssignments: GamepadPortAssignmentMap;
  onChangePreset: (preset: GamepadPresetId) => void;
  onChangeCustomMap: (nextMap: CustomGamepadMap) => void;
  onChangeAnalogToDpad: (val: boolean) => void;
  onChangePortAssignments: (next: GamepadPortAssignmentMap) => void;
  onClose: () => void;
}

const REMAPPABLE_BUTTONS: { button: RetroPadButton; label: string }[] = [
  { button: 'b', label: '✕ (Cruz / A)' },
  { button: 'a', label: '○ (Círculo / B)' },
  { button: 'y', label: '□ (Quadrado / X)' },
  { button: 'x', label: '△ (Triângulo / Y)' },
  { button: 'up', label: 'D-Pad Cima' },
  { button: 'down', label: 'D-Pad Baixo' },
  { button: 'left', label: 'D-Pad Esquerda' },
  { button: 'right', label: 'D-Pad Direita' },
  { button: 'l', label: 'L1' },
  { button: 'r', label: 'R1' },
  { button: 'l2', label: 'L2' },
  { button: 'r2', label: 'R2' },
  { button: 'select', label: 'Share / Select' },
  { button: 'start', label: 'Options / Start' },
];

export function BluetoothConfigDrawer({
  preset,
  customMap,
  analogToDpad,
  portAssignments,
  onChangePreset,
  onChangeCustomMap,
  onChangeAnalogToDpad,
  onChangePortAssignments,
  onClose,
}: Props) {
  const [gamepads, setGamepads] = useState<ConnectedGamepadInfo[]>(() => scanConnectedGamepads());
  const [listeningFor, setListeningFor] = useState<RetroPadButton | null>(null);
  const [lastDetectedInput, setLastDetectedInput] = useState<string>('');

  useEffect(() => {
    const refresh = () => setGamepads(scanConnectedGamepads());
    refresh();
    const id = window.setInterval(refresh, 700);
    window.addEventListener('gamepadconnected', refresh);
    window.addEventListener('gamepaddisconnected', refresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('gamepadconnected', refresh);
      window.removeEventListener('gamepaddisconnected', refresh);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    const poll = () => {
      const list = navigator.getGamepads?.() ?? [];
      for (let i = 0; i < list.length; i++) {
        const gp = list[i];
        if (!gp || !gp.connected) continue;
        const found = findFirstActiveBinding(gp);
        if (found) {
          setLastDetectedInput(`${gp.id.slice(0, 26)} -> ${formatBindingLabel(found)}`);
          if (listeningFor) {
            onChangeCustomMap({
              ...customMap,
              [listeningFor]: found,
            });
            setListeningFor(null);
          }
          break;
        }
      }
      raf = window.requestAnimationFrame(poll);
    };
    raf = window.requestAnimationFrame(poll);
    return () => window.cancelAnimationFrame(raf);
  }, [listeningFor, customMap, onChangeCustomMap]);

  const setPortForGamepad = (gpIndex: number, assignment: GamepadPortAssignment) => {
    onChangePortAssignments({
      ...portAssignments,
      [gpIndex]: assignment,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#05080F]/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[90vh] bg-[#111722] border border-white/10 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#0D121C]">
          <div className="flex items-center gap-2">
            <Bluetooth className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm sm:text-base font-bold text-white">
              Configurar Controle Bluetooth / USB & 2P
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configuração Bluetooth"
            className="p-2 rounded-lg bg-[#192232] border border-white/10 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-xs">
          {/* Connected devices & 2P slot assignment */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-slate-300 font-medium">
              <span>Controles Bluetooth / USB Detectados</span>
              <span className="font-mono text-sky-400">{gamepads.length} conectado(s)</span>
            </div>

            {gamepads.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#0B0F17] border border-white/10 text-slate-400 space-y-1.5">
                <p className="text-slate-200 font-medium">
                  Nenhum controle detectado ainda neste instante.
                </p>
                <p>
                  Pareie qualquer controle Bluetooth (PS4 DualShock 4, Xbox, Switch Pro, Ipega, GameSir, 8BitDo ou genérico) no Bluetooth do celular e aperte qualquer botão do controle para ativá-lo aqui.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {gamepads.map((gp, orderIdx) => {
                  const assigned = portAssignments[gp.index] ?? 'auto';
                  const effectivePort = assigned === 'auto' ? (orderIdx === 0 ? 1 : 2) : assigned;
                  return (
                    <div
                      key={gp.index}
                      className="p-3 rounded-lg bg-[#0B0F17] border border-sky-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">
                          {gp.detectedLabel}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {gp.id} · {gp.buttonsCount} botões
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-slate-400 mr-1">
                          Ativo em P{effectivePort}:
                        </span>
                        {(['auto', 1, 2] as GamepadPortAssignment[]).map((opt) => (
                          <button
                            key={String(opt)}
                            type="button"
                            onClick={() => setPortForGamepad(gp.index, opt)}
                            className={`px-2.5 py-1.5 rounded-md font-mono text-[11px] font-semibold cursor-pointer border transition-colors ${
                              assigned === opt
                                ? opt === 2
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                  : 'bg-sky-500 text-slate-950 border-sky-300'
                                : 'bg-[#192232] text-slate-300 border-white/10 hover:text-white'
                            }`}
                          >
                            {opt === 'auto' ? 'Auto' : `P${opt}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {lastDetectedInput && (
              <div className="text-[11px] font-mono text-emerald-400">
                Sinal recebido: {lastDetectedInput}
              </div>
            )}
          </div>

          {/* Preset & Analog option */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="bt-preset" className="block text-slate-400 mb-1.5">
                Perfil do Controle Bluetooth
              </label>
              <select
                id="bt-preset"
                value={preset}
                onChange={(e) => onChangePreset(e.target.value as GamepadPresetId)}
                className="w-full px-3 py-2 bg-[#0B0F17] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-400"
              >
                <option value="auto">Automático (Detecta PS4 / Xbox / Genérico)</option>
                <option value="ps4">PlayStation DualShock 4 / DualSense</option>
                <option value="xbox">Xbox Wireless / 8BitDo XInput</option>
                <option value="switch">Nintendo Switch Pro / Joy-Con</option>
                <option value="generic_android">Genérico Android (Ipega / GameSir / HID)</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-[#0B0F17] border border-white/10 rounded-lg cursor-pointer">
                <span className="text-slate-200">Analógico controla D-Pad</span>
                <input
                  type="checkbox"
                  checked={analogToDpad}
                  onChange={(e) => onChangeAnalogToDpad(e.target.checked)}
                  className="accent-sky-400 w-4 h-4"
                />
              </label>
            </div>
          </div>

          {/* Custom Remapper */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 font-medium">
                Remapear Botões (toque e aperte no controle Bluetooth)
              </span>
              <button
                type="button"
                onClick={() => {
                  setListeningFor(null);
                  onChangeCustomMap({});
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#192232] border border-white/10 text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Resetar Padrão
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {REMAPPABLE_BUTTONS.map(({ button, label }) => {
                const isListening = listeningFor === button;
                const mapped = customMap[button];
                return (
                  <button
                    key={button}
                    type="button"
                    onClick={() => setListeningFor(isListening ? null : button)}
                    className={`min-h-[40px] px-3 py-2 rounded-lg border flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                      isListening
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-[#0B0F17] border-white/10 text-slate-200 hover:border-white/25'
                    }`}
                  >
                    <span className="font-medium">{label}</span>
                    <span className="font-mono text-[11px] text-amber-300">
                      {isListening ? 'Aperte no controle...' : formatBindingLabel(mapped)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
