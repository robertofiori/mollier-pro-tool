import React, { useState, useEffect, useMemo } from 'react';
import { Snowflake, Camera, Gauge, LineChart } from 'lucide-react';

// --- BASES DE DATOS DE REFRIGERANTES ---
const db_refrigerantes = {
    'R134a': {
        name: 'R-134a', p_crit: 40.59, h_crit: 380, cp_vap: 0.9, cp_desc: 1.05,
        data: [
            [-30, 0.84, 161, 376], [-20, 1.33, 174, 382], [-10, 2.01, 187, 388], [0, 2.93, 200, 393],
            [10, 4.15, 214, 398], [20, 5.72, 228, 402], [30, 7.70, 242, 406], [40, 10.17, 257, 408],
            [50, 13.18, 272, 410], [60, 16.81, 289, 411], [70, 21.16, 306, 410], [80, 26.33, 325, 407]
        ]
    },
    'R410A': {
        name: 'R-410A', p_crit: 49.01, h_crit: 420, cp_vap: 1.15, cp_desc: 1.35,
        data: [
            [-30, 2.70, 153, 414], [-20, 4.00, 168, 418], [-10, 5.73, 183, 421], [0, 7.98, 200, 425],
            [10, 10.86, 218, 427], [20, 14.44, 238, 429], [30, 18.83, 259, 429], [40, 24.17, 282, 426],
            [50, 30.61, 308, 420], [60, 38.30, 340, 405]
        ]
    },
    'R404A': {
        name: 'R-404A', p_crit: 37.32, h_crit: 360, cp_vap: 0.95, cp_desc: 1.1,
        data: [
            [-35, 1.65, 150, 350], [-25, 2.50, 165, 355], [-15, 3.60, 178, 360], [-5, 5.10, 192, 365],
            [5, 7.00, 208, 368], [15, 9.40, 224, 371], [25, 12.40, 241, 371], [35, 16.10, 260, 368],
            [45, 20.50, 280, 362], [55, 25.80, 305, 348]
        ]
    }
};

const defaults = {
    'heladera': { ref: 'R134a', vals: [2, 0, 160, 65, 35] },
    'aire':     { ref: 'R410A', vals: [115, 10, 350, 75, 40] },
    'camara':   { ref: 'R404A', vals: [35, -5, 260, 80, 38] }
};

function interpolar(valor_x, idx_x, idx_y, data) {
    if (valor_x <= data[0][idx_x]) return data[0][idx_y];
    if (valor_x >= data[data.length-1][idx_x]) return data[data.length-1][idx_y];
    for (let i = 0; i < data.length - 1; i++) {
        if (valor_x >= data[i][idx_x] && valor_x <= data[i+1][idx_x]) {
            let y1 = data[i][idx_y], y2 = data[i+1][idx_y];
            return y1 + (valor_x - data[i][idx_x]) * (y2 - y1) / (data[i+1][idx_x] - data[i][idx_x]);
        }
    }
    return data[0][idx_y]; 
}

// COMPONENTES DE ESQUEMAS FÍSICOS
const Badge = ({ top, left, num, text }) => (
    <div className="absolute w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shadow border-2 border-white -translate-x-1/2 -translate-y-1/2 z-20 cursor-help transition-transform hover:scale-125 group" style={{ top, left }}>
        {num}
        <span className="invisible opacity-0 group-hover:visible group-hover:opacity-100 absolute bottom-full mb-2 w-36 bg-slate-800 text-white text-xs text-center p-1.5 rounded transition-opacity shadow-lg">
            {text}
        </span>
    </div>
);

const EsquemaHeladera = () => (
    <div className="relative w-full h-full flex items-center justify-center">
        <svg className="w-full h-full max-h-[350px]" viewBox="0 0 400 350" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="120" y="20" width="160" height="300" rx="10" fill="#f8fafc" stroke="#94a3b8" strokeWidth="4"/>
            <rect x="130" y="30" width="140" height="80" rx="5" fill="#e0f2fe" stroke="#bae6fd" strokeWidth="2"/>
            <rect x="130" y="120" width="140" height="190" rx="5" fill="#f1f5f9"/>
            <path d="M295,40 L310,40 L310,250 L295,250" stroke="#ef4444" strokeWidth="4" strokeLinejoin="round"/>
            <path d="M295,70 L310,70 M295,100 L310,100 M295,130 L310,130 M295,160 L310,160 M295,190 L310,190 M295,220 L310,220" stroke="#ef4444" strokeWidth="4"/>
            <circle cx="200" cy="285" r="25" fill="#1e293b"/>
            <path d="M185,275 C185,260 215,260 215,275" fill="#334155"/>
            <path d="M140,50 L250,50 L250,70 L140,70 L140,90 L250,90" stroke="#3b82f6" strokeWidth="4" strokeLinejoin="round" fill="none"/>
            <path d="M225,285 L310,285 L310,250" stroke="#ef4444" strokeWidth="3" fill="none"/>
            <path d="M175,285 L120,285 L120,90 L140,90" stroke="#3b82f6" strokeWidth="4" fill="none"/>
            <path d="M295,40 L280,40 L280,20 L150,20 L150,50 L140,50" stroke="#eab308" strokeWidth="2" fill="none"/>
            <ellipse cx="288" cy="40" rx="10" ry="5" fill="#f59e0b" transform="rotate(-90 288 40)"/>
        </svg>
        <Badge top="81%" left="32%" num="1" text="1. Retorno al Compresor" />
        <Badge top="81%" left="65%" num="2" text="2. Descarga del Compresor" />
        <Badge top="11%" left="72%" num="3" text="3. Salida Filtro (Líquido)" />
        <Badge top="14%" left="35%" num="4" text="4. Entrada Evaporador" />
    </div>
);

const EsquemaAire = () => (
    <div className="relative w-full h-full flex items-center justify-center">
        <svg className="w-full h-full max-h-[350px]" viewBox="0 0 400 350" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="40" y="40" width="140" height="60" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3"/>
            <path d="M50,70 L170,70 M50,80 L170,80" stroke="#bae6fd" strokeWidth="2"/>
            <text x="110" y="95" fontFamily="sans-serif" fontSize="10" fill="#64748b" textAnchor="middle">UNIDAD INTERIOR</text>
            <rect x="220" y="160" width="140" height="150" rx="5" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="3"/>
            <circle cx="290" cy="235" r="40" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="2"/>
            <path d="M290,195 L290,275 M250,235 L330,235 M262,207 L318,263 M262,263 L318,207" stroke="#cbd5e1" strokeWidth="2"/>
            <text x="290" y="300" fontFamily="sans-serif" fontSize="10" fill="#64748b" textAnchor="middle">UNIDAD EXTERIOR</text>
            <rect x="230" y="260" width="30" height="40" rx="5" fill="#1e293b"/>
            <circle cx="220" cy="190" r="6" fill="#f59e0b"/> 
            <circle cx="220" cy="220" r="8" fill="#3b82f6"/> 
            <path d="M220,190 L180,190 L180,60 L140,60" stroke="#ef4444" strokeWidth="2" fill="none"/>
            <path d="M220,220 L160,220 L160,80 L140,80" stroke="#3b82f6" strokeWidth="4" fill="none"/>
            <path d="M245,260 L245,180 L350,180 L350,280 L255,280" stroke="#ef4444" strokeWidth="3" fill="none"/>
            <path d="M235,260 L235,220 L220,220" stroke="#3b82f6" strokeWidth="4" fill="none"/>
        </svg>
        <Badge top="63%" left="55%" num="1" text="1. Válvula de Servicio (Gas)" />
        <Badge top="74%" left="61%" num="2" text="2. Descarga del Compresor" />
        <Badge top="54%" left="55%" num="3" text="3. Válvula Servicio (Líquido)" />
        <Badge top="17%" left="35%" num="4" text="4. Entrada al Evaporador" />
    </div>
);

const EsquemaCamara = () => (
    <div className="relative w-full h-full flex items-center justify-center">
        <svg className="w-full h-full max-h-[350px]" viewBox="0 0 400 350" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="40" width="180" height="260" fill="#f8fafc" stroke="#94a3b8" strokeWidth="8"/>
            <text x="110" y="290" fontFamily="sans-serif" fontSize="12" fontWeight="bold" fill="#64748b" textAnchor="middle">CÁMARA FRIGORÍFICA</text>
            <rect x="40" y="50" width="100" height="40" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="2"/>
            <circle cx="60" cy="70" r="10" fill="#f8fafc"/><circle cx="120" cy="70" r="10" fill="#f8fafc"/>
            <rect x="240" y="180" width="140" height="120" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="3"/>
            <circle cx="310" cy="240" r="35" fill="#cbd5e1"/>
            <rect x="250" y="240" width="30" height="50" rx="5" fill="#1e293b"/> 
            <rect x="250" y="190" width="20" height="40" rx="10" fill="#f59e0b"/> 
            <path d="M140,60 L220,60 L220,195 L250,195" stroke="#ef4444" strokeWidth="3" fill="none"/>
            <path d="M140,80 L200,80 L200,280 L250,280" stroke="#3b82f6" strokeWidth="5" fill="none"/> 
            <path d="M265,240 L265,210 L340,210 L340,290 L280,290" stroke="#ef4444" strokeWidth="3" fill="none"/> 
            <path d="M130,50 L140,60 L130,70 Z" fill="#facc15"/>
        </svg>
        <Badge top="80%" left="62%" num="1" text="1. Succión Compresor" />
        <Badge top="68%" left="66%" num="2" text="2. Descarga Compresor" />
        <Badge top="56%" left="62%" num="3" text="3. Salida Recibidor/Filtro" />
        <Badge top="17%" left="33%" num="4" text="4. Salida Válvula VET" />
    </div>
);

export default function App() {
    // --- ESTADOS ---
    const [systemType, setSystemType] = useState('heladera');
    const [gas, setGas] = useState('R134a');
    const [pBaja, setPBaja] = useState(2);
    const [tSuc, setTSuc] = useState(0);
    const [pAlta, setPAlta] = useState(160);
    const [tDesc, setTDesc] = useState(65);
    const [tLiq, setTLiq] = useState(35);
    const [plotlyLoaded, setPlotlyLoaded] = useState(false);

    // --- CARGAR SCRIPT DE PLOTLY ---
    useEffect(() => {
        if (window.Plotly) {
            setPlotlyLoaded(true);
            return;
        }
        const script = document.createElement("script");
        script.src = "https://cdn.plot.ly/plotly-2.27.0.min.js";
        script.onload = () => setPlotlyLoaded(true);
        document.head.appendChild(script);
    }, []);

    // --- MANEJO DE EVENTOS ---
    const handleSystemChange = (e) => {
        const sys = e.target.value;
        setSystemType(sys);
        const defs = defaults[sys];
        setGas(defs.ref);
        setPBaja(defs.vals[0]);
        setTSuc(defs.vals[1]);
        setPAlta(defs.vals[2]);
        setTDesc(defs.vals[3]);
        setTLiq(defs.vals[4]);
    };

    // --- CÁLCULOS TERMODINÁMICOS ---
    const stats = useMemo(() => {
        const ref = db_refrigerantes[gas];
        const pbBar = (parseFloat(pBaja || 0) / 14.22) + 1;
        const paBar = (parseFloat(pAlta || 0) / 14.22) + 1;
        
        const tsBaja = interpolar(pbBar, 1, 0, ref.data);
        const tsAlta = interpolar(paBar, 1, 0, ref.data);
        
        const rec = parseFloat(tSuc || 0) - tsBaja;
        const sub = tsAlta - parseFloat(tLiq || 0);
        const rc = pbBar > 0 ? paBar / pbBar : 0;

        const hVapSatBaja = interpolar(pbBar, 1, 3, ref.data);
        const h1 = hVapSatBaja + ref.cp_vap * rec;
        
        const hVapSatAlta = interpolar(paBar, 1, 3, ref.data);
        const h2 = hVapSatAlta + ref.cp_desc * (parseFloat(tDesc || 0) - tsAlta);
        
        const h3 = interpolar(parseFloat(tLiq || 0), 0, 2, ref.data);
        const h4 = h3;

        const cop = (h2 - h1) !== 0 ? (h1 - h4) / (h2 - h1) : 0;

        return { pbBar, paBar, tsBaja, rec, sub, rc, cop, h1, h2, h3, h4, ref };
    }, [gas, pBaja, tSuc, pAlta, tDesc, tLiq]);

    // --- DIBUJAR GRÁFICO ---
    useEffect(() => {
        if (!plotlyLoaded || !document.getElementById('mollierChart')) return;

        const { ref, pbBar, paBar, h1, h2, h3, h4 } = stats;

        const campanaX = [], campanaY = [];
        ref.data.forEach(r => { campanaX.push(r[2]); campanaY.push(r[1]); });
        campanaX.push(ref.h_crit); campanaY.push(ref.p_crit);
        for (let i = ref.data.length - 1; i >= 0; i--) { 
            campanaX.push(ref.data[i][3]); campanaY.push(ref.data[i][1]); 
        }

        const traceCampana = {
            x: campanaX, y: campanaY, mode: 'lines', name: 'Curva Saturación',
            line: { color: '#94a3b8', width: 2 }, hoverinfo: 'none'
        };

        const traceCiclo = {
            x: [h1, h2, h3, h4, h1],
            y: [pbBar, paBar, paBar, pbBar, pbBar],
            mode: 'lines+markers', name: 'Ciclo Actual',
            line: { color: '#0ea5e9', width: 3 },
            marker: { color: '#10b981', size: 10, line: { color: '#fff', width: 2 } },
            fill: 'toself', fillcolor: 'rgba(14, 165, 233, 0.15)',
            text: ['1 (Retorno)', '2 (Descarga)', '3 (Líquido)', '4 (Expansión)', '1 (Retorno)'],
            hovertemplate: '<b>%{text}</b><br>P: %{y:.2f} bar<br>h: %{x:.1f} kJ/kg<extra></extra>'
        };

        const layout = {
            margin: { l: 50, r: 20, t: 10, b: 40 },
            xaxis: { title: '<b>Entalpía (kJ/kg)</b>', range: [100, 500], gridcolor: '#f1f5f9' },
            yaxis: { 
                type: 'log', title: '<b>Presión Absoluta (bar)</b>', 
                range: [Math.log10(0.8), Math.log10(60)], gridcolor: '#f1f5f9',
                tickvals: [1, 2, 5, 10, 20, 40, 60], ticktext: ['1', '2', '5', '10', '20', '40', '60']
            },
            plot_bgcolor: '#ffffff', paper_bgcolor: '#ffffff', showlegend: true,
            legend: { x: 0.05, y: 0.95, bgcolor: 'rgba(255,255,255,0.8)' }
        };

        window.Plotly.newPlot('mollierChart', [traceCampana, traceCiclo], layout, { responsive: true, displayModeBar: false });
    }, [plotlyLoaded, stats]);

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-6 text-slate-800 font-sans">
            <div className="max-w-7xl mx-auto">
                {/* HEADER */}
                <header className="mb-6 flex flex-col md:flex-row md:items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 flex items-center">
                            <Snowflake className="text-blue-500 mr-2" /> Mollier Pro Tool
                        </h1>
                        <p className="text-slate-500 text-sm mt-1">Análisis Termodinámico y Puntos de Medición</p>
                    </div>
                    <div className="mt-4 md:mt-0 flex gap-4">
                        <div className="flex flex-col">
                            <label className="text-xs font-bold text-slate-500 uppercase">Sistema</label>
                            <select value={systemType} onChange={handleSystemChange} className="mt-1 block w-full rounded-md border-slate-300 bg-slate-50 focus:border-blue-500 focus:ring-blue-500 p-2 border font-semibold outline-none">
                                <option value="heladera">Heladera Doméstica</option>
                                <option value="aire">Aire Acondicionado Split</option>
                                <option value="camara">Cámara / Comercial</option>
                            </select>
                        </div>
                        <div className="flex flex-col">
                            <label className="text-xs font-bold text-slate-500 uppercase">Gas</label>
                            <select value={gas} onChange={(e) => setGas(e.target.value)} className="mt-1 block w-full rounded-md border-slate-300 bg-blue-50 text-blue-700 focus:border-blue-500 focus:ring-blue-500 p-2 border font-bold outline-none">
                                <option value="R134a">R-134a</option>
                                <option value="R410A">R-410A</option>
                                <option value="R404A">R-404A</option>
                            </select>
                        </div>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* COLUMNA IZQUIERDA */}
                    <div className="lg:col-span-5 space-y-6">
                        
                        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
                            <h2 className="text-base font-bold mb-3 flex items-center"><Camera className="text-slate-400 mr-2 w-5 h-5"/> Corte Físico: ¿Dónde Medir?</h2>
                            <div className="relative w-full h-[350px] bg-white rounded-12 border border-slate-200 overflow-hidden">
                                {systemType === 'heladera' && <EsquemaHeladera />}
                                {systemType === 'aire' && <EsquemaAire />}
                                {systemType === 'camara' && <EsquemaCamara />}
                            </div>
                        </div>

                        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
                            <h2 className="text-base font-bold mb-3 flex items-center"><Gauge className="text-slate-400 mr-2 w-5 h-5"/> Lecturas (Manómetro y Sondas)</h2>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                                    <h3 className="font-bold text-blue-700 text-xs uppercase mb-3 border-b border-blue-200 pb-1">Baja (Succión)</h3>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-600">Presión (PSI)</label>
                                            <input type="number" value={pBaja} onChange={e=>setPBaja(e.target.value)} className="w-full rounded p-2 border text-sm outline-none focus:border-blue-400" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-600"><span className="bg-emerald-500 text-white px-1 rounded mr-1">1</span> T. Succión (°C)</label>
                                            <input type="number" value={tSuc} onChange={e=>setTSuc(e.target.value)} className="w-full rounded p-2 border text-sm outline-none focus:border-blue-400" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-600"><span className="bg-emerald-500 text-white px-1 rounded mr-1">4</span> T. Evap. (°C)</label>
                                            <input type="number" value={stats.tsBaja.toFixed(1)} readOnly className="w-full rounded p-2 border text-sm bg-slate-100" />
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-red-50 p-4 rounded-lg border border-red-100">
                                    <h3 className="font-bold text-red-700 text-xs uppercase mb-3 border-b border-red-200 pb-1">Alta (Descarga)</h3>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-600">Presión (PSI)</label>
                                            <input type="number" value={pAlta} onChange={e=>setPAlta(e.target.value)} className="w-full rounded p-2 border text-sm outline-none focus:border-red-400" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-600"><span className="bg-emerald-500 text-white px-1 rounded mr-1">2</span> T. Descarga (°C)</label>
                                            <input type="number" value={tDesc} onChange={e=>setTDesc(e.target.value)} className="w-full rounded p-2 border text-sm outline-none focus:border-red-400" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-600"><span className="bg-emerald-500 text-white px-1 rounded mr-1">3</span> T. Líquido (°C)</label>
                                            <input type="number" value={tLiq} onChange={e=>setTLiq(e.target.value)} className="w-full rounded p-2 border text-sm outline-none focus:border-red-400" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* COLUMNA DERECHA */}
                    <div className="lg:col-span-7">
                        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 h-full flex flex-col">
                            <h2 className="text-base font-bold mb-3 flex items-center"><LineChart className="text-slate-400 mr-2 w-5 h-5" /> Diagrama P-h ({db_refrigerantes[gas].name})</h2>
                            
                            <div className="relative w-full flex-grow" style={{minHeight: '450px'}}>
                                {plotlyLoaded ? (
                                    <div id="mollierChart" className="absolute inset-0"></div>
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-400">Cargando motor gráfico...</div>
                                )}
                            </div>

                            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
                                <div className="bg-blue-50 p-2 rounded border border-blue-100">
                                    <div className="text-[10px] text-blue-500 font-bold uppercase">Recalentamiento</div>
                                    <div className="text-lg font-bold text-slate-800">{stats.rec > 0 ? stats.rec.toFixed(1) : 0} K</div>
                                </div>
                                <div className="bg-red-50 p-2 rounded border border-red-100">
                                    <div className="text-[10px] text-red-500 font-bold uppercase">Subenfriamiento</div>
                                    <div className="text-lg font-bold text-slate-800">{stats.sub > 0 ? stats.sub.toFixed(1) : 0} K</div>
                                </div>
                                <div className="bg-slate-50 p-2 rounded border border-slate-200">
                                    <div className="text-[10px] text-slate-500 font-bold uppercase">Rel. Compresión</div>
                                    <div className="text-lg font-bold text-slate-800">{stats.rc.toFixed(1)} : 1</div>
                                </div>
                                <div className="bg-slate-50 p-2 rounded border border-slate-200">
                                    <div className="text-[10px] text-slate-500 font-bold uppercase">COP (Estimado)</div>
                                    <div className="text-lg font-bold text-emerald-600">{stats.cop > 0 && stats.cop < 15 ? stats.cop.toFixed(2) : 'N/A'}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}