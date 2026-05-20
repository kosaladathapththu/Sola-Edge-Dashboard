import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  CloudSun,
  Database,
  Leaf,
  Moon,
  Power,
  RadioTower,
  RefreshCw,
  Sun,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "./index.css";

const API_URL = "http://127.0.0.1:1880/api/solar/latest";

const plantInfo = {
  code: "CSPK",
  name: "Ceylex Solar Power Kuliyapitiya",
  dcCapacity: "995.1 kWp",
  acCapacity: "1000 kW",
};

const inverterBase = [
  { id: "IN-01", status: "normal" },
  { id: "IN-02", status: "normal" },
  { id: "IN-03", status: "standby" },
  { id: "IN-04", status: "fault" },
  { id: "IN-05", status: "normal" },
];

const defaultApiData = {
  plantName: "Ceylex Solar Power Kuliyapitiya",
  connectionStatus: "Offline",
  activePower: 0,
  reactivePower: 0,
  powerFactor: 0,
  gridFrequency: 0,
  voltageAB: 0,
  voltageBC: 0,
  voltageCA: 0,
  currentA: 0,
  currentB: 0,
  currentC: 0,
  temperature: 0,
  dailyEnergy: 0,
  totalEnergy: 0,
  alarm1Code: 0,
  alarm1Active: 0,
  alarm1Text: "No live data",
  lastUpdated: "No data yet",
};

function createSimulationData() {
  const activePower = 642.4;
  const dailyYield = 2243.8;
  const totalEnergy = 697124.0;

  return {
    ...defaultApiData,
    plantName: plantInfo.name,
    connectionStatus: "Simulation",
    activePower,
    reactivePower: 15.8,
    powerFactor: 0.99,
    gridFrequency: 50.03,
    temperature: 48.7,
    dailyEnergy: dailyYield,
    totalEnergy,
    alarm1Active: 0,
    alarm1Text: "OK",
    lastUpdated: new Date().toLocaleString(),
  };
}

function formatNumber(value, digits = 1) {
  const num = Number(value || 0);
  return num.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function getStatusLabel(status) {
  if (status === "normal") return "Normal";
  if (status === "standby") return "Standby";
  if (status === "fault") return "Fault";
  return "Offline";
}

function getStatusIcon(status) {
  if (status === "normal") return <CheckCircle2 size={15} />;
  if (status === "standby") return <Power size={15} />;
  if (status === "fault") return <AlertTriangle size={15} />;
  return <RadioTower size={15} />;
}

function SummaryCard({ title, value, unit, icon: Icon, type }) {
  return (
    <div className={`summary-card ${type}`}>
      <div className="summary-card-header">
        <span>{title}</span>
        <Icon size={24} />
      </div>

      <div className="summary-card-value">
        {value}
        <small>{unit}</small>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const normalized =
    status === "Online" || status === "Simulation"
      ? "online"
      : status === "Offline"
      ? "offline"
      : "warning";

  return (
    <span className={`status-pill ${normalized}`}>
      <span className="status-dot" />
      {status}
    </span>
  );
}

function InverterCard({ inverter }) {
  return (
    <div className={`inverter-card ${inverter.status}`}>
      <div className="inverter-top">
        <div>
          <h3>{inverter.id}</h3>
          <span className={`inverter-status ${inverter.status}`}>
            {getStatusIcon(inverter.status)}
            {getStatusLabel(inverter.status)}
          </span>
        </div>

        <div className="inverter-led" />
      </div>

      <div className="inverter-grid">
        <div>
          <span>Active Power</span>
          <strong>{formatNumber(inverter.activePower)} kW</strong>
        </div>
        <div>
          <span>Reactive Power</span>
          <strong>{formatNumber(inverter.reactivePower)} kvar</strong>
        </div>
        <div>
          <span>Daily Yield</span>
          <strong>{formatNumber(inverter.dailyYield)} kWh</strong>
        </div>
        <div>
          <span>Alarm</span>
          <strong>{inverter.alarm}</strong>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [apiData, setApiData] = useState(defaultApiData);
  const [isSimulation, setIsSimulation] = useState(true);
  const [isDark, setIsDark] = useState(false);
  const [apiError, setApiError] = useState(false);

  const fetchLiveData = async () => {
    if (isSimulation) {
      setApiData(createSimulationData());
      setApiError(false);
      return;
    }

    try {
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Node-RED API failed");
      }

      const data = await response.json();

      setApiData({
        ...defaultApiData,
        ...data,
        plantName: plantInfo.name,
      });

      setApiError(false);
    } catch (error) {
      console.error("API Error:", error);

      setApiError(true);

      setApiData((prev) => ({
        ...prev,
        connectionStatus: "Offline",
        alarm1Active: 1,
        alarm1Text: "Node-RED API not connected",
        lastUpdated: "API connection failed",
      }));
    }
  };

  useEffect(() => {
    fetchLiveData();

    const interval = setInterval(() => {
      fetchLiveData();
    }, 3000);

    return () => clearInterval(interval);
  }, [isSimulation]);

  const inverters = useMemo(() => {
    if (!isSimulation) {
      const activeShare = Number(apiData.activePower || 0) / inverterBase.length;
      const dailyShare = Number(apiData.dailyEnergy || 0) / inverterBase.length;
      const reactiveShare = Number(apiData.reactivePower || 0) / inverterBase.length;

      return inverterBase.map((item) => ({
        ...item,
        status: apiData.connectionStatus === "Online" ? "normal" : "offline",
        activePower: activeShare,
        reactivePower: reactiveShare,
        dailyYield: dailyShare,
        alarm: apiData.alarm1Active ? "Alarm" : "OK",
      }));
    }

    return [
      {
        id: "IN-01",
        status: "normal",
        activePower: 128.4,
        reactivePower: 2.4,
        dailyYield: 451.2,
        alarm: "OK",
      },
      {
        id: "IN-02",
        status: "normal",
        activePower: 131.8,
        reactivePower: 3.1,
        dailyYield: 462.7,
        alarm: "OK",
      },
      {
        id: "IN-03",
        status: "standby",
        activePower: 95.5,
        reactivePower: 2.8,
        dailyYield: 390.4,
        alarm: "Standby",
      },
      {
        id: "IN-04",
        status: "fault",
        activePower: 0,
        reactivePower: 0,
        dailyYield: 0,
        alarm: "Fault",
      },
      {
        id: "IN-05",
        status: "normal",
        activePower: 286.7,
        reactivePower: 7.5,
        dailyYield: 939.5,
        alarm: "OK",
      },
    ];
  }, [apiData, isSimulation]);

  const chartData = inverters.map((inverter) => ({
    name: inverter.id,
    yield: Number(inverter.dailyYield || 0),
  }));

  const co2Reduction = Number(apiData.totalEnergy || 0) * 0.71 / 1000;
  const treesEquivalent = (Number(apiData.totalEnergy || 0) * 0.71) / 21.77;

  return (
    <div className={isDark ? "app dark" : "app"}>
      <header className="edge-header">
        <div className="logo-block">
          <div className="logo-mark logo-image-box">
    <img src="/images/logo.png" alt="Ceylex Logo" />
</div>

          <div>
            <h1>{plantInfo.name}</h1>
            <p>Edge Dashboard · {plantInfo.code}</p>
          </div>
        </div>

        <div className="header-actions">
          <StatusPill status={apiError ? "Offline" : apiData.connectionStatus} />

          <button
            className="mode-btn"
            onClick={() => setIsSimulation((prev) => !prev)}
          >
            <Database size={17} />
            {isSimulation ? "Simulation Mode" : "Live Mode"}
          </button>

          <button className="mode-btn" onClick={() => setIsDark((prev) => !prev)}>
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
            {isDark ? "Day Mode" : "Night Mode"}
          </button>
        </div>
      </header>

      <main className="edge-main">
        <section className="plant-strip">
          <div>
            <span>Plant DC Capacity</span>
            <strong>{plantInfo.dcCapacity}</strong>
          </div>

          <div>
            <span>Plant AC Capacity</span>
            <strong>{plantInfo.acCapacity}</strong>
          </div>

          <div>
            <span>Grid Frequency</span>
            <strong>{formatNumber(apiData.gridFrequency, 2)} Hz</strong>
          </div>

          <div>
            <span>Power Factor</span>
            <strong>{formatNumber(apiData.powerFactor, 2)}</strong>
          </div>

          <div>
            <span>Last Update</span>
            <strong>{apiData.lastUpdated}</strong>
          </div>
        </section>

        <section className="summary-grid">
          <SummaryCard
            title="Total Energy"
            value={formatNumber(apiData.totalEnergy)}
            unit="kWh"
            icon={BarChart3}
            type="energy"
          />

          <SummaryCard
            title="Real-Time Active Power"
            value={formatNumber(apiData.activePower)}
            unit="kW"
            icon={Zap}
            type="power"
          />

          <SummaryCard
            title="Daily Yield"
            value={formatNumber(apiData.dailyEnergy)}
            unit="kWh"
            icon={Activity}
            type="yield"
          />
        </section>

        <section className="content-layout">
          <div className="left-area">
            <div className="section-title">
              <div>
                <h2>Inverter Monitoring</h2>
                <p>Status color: Green = Normal, Yellow = Standby, Red = Fault</p>
              </div>

              <button className="refresh-btn" onClick={fetchLiveData}>
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            <div className="inverter-list">
              {inverters.map((inverter) => (
                <InverterCard key={inverter.id} inverter={inverter} />
              ))}
            </div>
          </div>

          <aside className="right-area">
            <div className="panel">
              <div className="panel-title">
                <h2>Daily Yield Overview</h2>
                <p>Inverter-wise daily generation</p>
              </div>

              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="yield" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="panel small-panel">
              <div className="panel-title">
                <h2>Carbon Footprint</h2>
                <p>Calculated from energy generation</p>
              </div>

              <div className="carbon-grid">
                <div>
                  <Leaf size={22} />
                  <span>CO₂ Reduction</span>
                  <strong>{formatNumber(co2Reduction, 2)} tons</strong>
                </div>

                <div>
                  <CloudSun size={22} />
                  <span>Trees Equivalent</span>
                  <strong>{Math.round(treesEquivalent).toLocaleString()}</strong>
                </div>
              </div>
            </div>

            <div className="panel small-panel">
              <div className="panel-title">
                <h2>Alarm Summary</h2>
                <p>Plant-level alarm status</p>
              </div>

              <div className={apiData.alarm1Active ? "alarm active" : "alarm"}>
                <AlertTriangle size={22} />
                <div>
                  <strong>{apiData.alarm1Active ? "Alarm Active" : "Normal"}</strong>
                  <span>{apiData.alarm1Text}</span>
                </div>
              </div>
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}