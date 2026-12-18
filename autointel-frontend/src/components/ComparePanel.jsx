import { Trophy, Zap, Gauge, TimerReset, Layers, BadgeIndianRupee } from "lucide-react";

function getBestSlugs(cars, key, mode = "max") {
  const valid = cars
    .map((c) => ({ slug: c.slug, val: c[key] }))
    .filter((item) => typeof item.val === "number" && !Number.isNaN(item.val));

  if (!valid.length) return new Set();
  const target =
    mode === "min"
      ? Math.min(...valid.map((v) => v.val))
      : Math.max(...valid.map((v) => v.val));

  return new Set(valid.filter((v) => v.val === target).map((v) => v.slug));
}

function ComparePanel({ cars = [] }) {
  if (cars.length < 2) return null;

  const hpWinners = getBestSlugs(cars, "horsepower_num", "max");
  const speedWinners = getBestSlugs(cars, "top_speed_num", "max");
  const accelWinners = getBestSlugs(cars, "acceleration_num", "min");
  const torqueWinners = getBestSlugs(cars, "torque_num", "max");
  const priceWinners = getBestSlugs(cars, "price_num", "min");

  const maxHp = Math.max(...cars.map((c) => c.horsepower_num || 0), 1);
  const maxSpeed = Math.max(...cars.map((c) => c.top_speed_num || 0), 1);
  const maxTorque = Math.max(...cars.map((c) => c.torque_num || 0), 1);

  const specRows = [
    { label: "Horsepower", key: "horsepower", winners: hpWinners },
    { label: "Top Speed", key: "top_speed", winners: speedWinners },
    { label: "0–100 km/h", key: "performance_0_100", winners: accelWinners },
    { label: "Torque", key: "torque", winners: torqueWinners },
    { label: "Price (INR)", key: "price", winners: priceWinners },
    { label: "Engine", key: "engine", winners: new Set() },
    { label: "Displacement / Pack", key: "cc_battery_capacity", winners: new Set() },
    { label: "Fuel Type", key: "fuel_type", winners: new Set() },
    { label: "Seats", key: "seats", winners: new Set() },
  ];

  const barMetrics = [
    { title: "Horsepower Output", icon: <Zap size={16} />, key: "horsepower_num", labelKey: "horsepower", max: maxHp, color: "#ff7a00" },
    { title: "Top Speed", icon: <Gauge size={16} />, key: "top_speed_num", labelKey: "top_speed", max: maxSpeed, color: "#22c55e" },
    { title: "Torque Delivery", icon: <Layers size={16} />, key: "torque_num", labelKey: "torque", max: maxTorque, color: "#60a5fa" },
  ];

  return (
    <div className="compare-panel-stack">
      <div className="compare-bars-grid">
        {barMetrics.map((metric) => (
          <div key={metric.key} className="compare-bar-card">
            <div className="compare-bar-head">
              {metric.icon}
              <h4>{metric.title}</h4>
            </div>
            <div className="compare-bar-list">
              {cars.map((car) => {
                const val = car[metric.key] || 0;
                const pct = Math.max(8, Math.round((val / metric.max) * 100));
                return (
                  <div key={car.slug} className="compare-bar-row">
                    <div className="compare-bar-meta">
                      <span>{car.car_name}</span>
                      <strong>{car[metric.labelKey] || "N/A"}</strong>
                    </div>
                    <div className="compare-bar-track">
                      <div
                        className="compare-bar-fill"
                        style={{ width: `${pct}%`, background: metric.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="compare-table-wrap">
        <div
          className="compare-table"
          style={{
            gridTemplateColumns: `200px repeat(${cars.length}, minmax(180px, 1fr))`,
          }}
        >
          <div className="compare-cell compare-cell--head">Specification</div>
          {cars.map((car) => (
            <div key={`head-${car.slug}`} className="compare-cell compare-cell--head">
              <span className="compare-cell-brand">{car.company}</span>
              <strong>{car.car_name}</strong>
            </div>
          ))}

          {specRows.map((row) => (
            <div key={row.label} className="compare-row-group">
              <div className="compare-cell compare-cell--label">{row.label}</div>
              {cars.map((car) => {
                const isWinner = row.winners.has(car.slug);
                return (
                  <div
                    key={`${row.label}-${car.slug}`}
                    className={`compare-cell ${isWinner ? "compare-cell--winner" : ""}`}
                  >
                    <span>{car[row.key] || "N/A"}</span>
                    {isWinner && (
                      <span className="compare-win-pill" title="Category leader">
                        <Trophy size={12} /> Best
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="compare-summary-badges">
        {cars.map((car) => {
          const wins = [
            hpWinners.has(car.slug) ? "Power" : null,
            speedWinners.has(car.slug) ? "Top Speed" : null,
            accelWinners.has(car.slug) ? "0–100 Sprint" : null,
            torqueWinners.has(car.slug) ? "Torque" : null,
            priceWinners.has(car.slug) ? "Best Value" : null,
          ].filter(Boolean);

          return (
            <div key={`summary-${car.slug}`} className="compare-summary-card">
              <div className="compare-summary-title">
                <TimerReset size={15} />
                <strong>{car.company} {car.car_name}</strong>
              </div>
              <div className="compare-summary-wins">
                {wins.length ? (
                  wins.map((w) => (
                    <span key={w} className="compare-win-tag">
                      <BadgeIndianRupee size={12} /> {w}
                    </span>
                  ))
                ) : (
                  <span className="compare-no-wins">Balanced contender</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ComparePanel;
