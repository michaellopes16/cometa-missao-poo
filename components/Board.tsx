import { GameView, ROUTES } from "@/lib/types";
const COLORS = ["#63e1d3", "#bda1ff", "#ffce75"];
export function location(route: number, pos: number) {
  if (pos === 0) return { x: 450, y: 580 };
  if (pos >= 30) return { x: 450, y: 45 };
  const k = pos - 1,
    row = Math.floor(k / 3),
    col = row % 2 ? 2 - (k % 3) : k % 3;
  return { x: 110 + route * 280 + col * 70, y: 515 - row * 44 };
}
function kind(i: number) {
  if ([4, 10, 16, 24].includes(i)) return "event";
  if ([8, 20, 27].includes(i)) return "portal";
  if (i % 3 === 0) return "mini";
  return "card";
}
export default function Board({ game }: { game: GameView }) {
  return (
    <div className="board">
      <div className="board-landscape" />
      <svg
        viewBox="0 0 920 630"
        role="img"
        aria-label="Tabuleiro com três rotas de 30 casas. As posições também aparecem na lista de jogadores."
      >
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>
        {COLORS.map((color, route) => {
          const coords = Array.from({ length: 31 }, (_, i) =>
            location(route, i),
          );
          return (
            <g key={route}>
              <polyline
                points={coords.map((p) => `${p.x},${p.y}`).join(" ")}
                stroke={color}
                strokeWidth="13"
                fill="none"
                opacity=".08"
              />
              <polyline
                points={coords.map((p) => `${p.x},${p.y}`).join(" ")}
                stroke={color}
                strokeWidth="3"
                fill="none"
                opacity=".5"
              />
              {Array.from({ length: 29 }, (_, n) => {
                const i = n + 1,
                  p = location(route, i),
                  k = kind(i);
                return (
                  <g key={i}>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="15"
                      stroke={k === "event" ? "#ff9ba6" : color}
                      fill="#14213a"
                      strokeWidth="2"
                    />
                    <text
                      x={p.x}
                      y={p.y + 5}
                      fill={k === "event" ? "#ff9ba6" : color}
                      fontSize="13"
                      textAnchor="middle"
                      fontWeight="700"
                    >
                      {k === "mini"
                        ? "✦"
                        : k === "portal"
                          ? "↔"
                          : k === "event"
                            ? "!"
                            : i}
                    </text>
                  </g>
                );
              })}
              <text
                x={180 + route * 280}
                y="620"
                textAnchor="middle"
                fill={color}
                fontSize="16"
                fontWeight="600"
              >
                {ROUTES[route]}
              </text>
            </g>
          );
        })}
        <rect
          x="353"
          y="19"
          width="194"
          height="46"
          rx="18"
          fill="#183a3c"
          stroke="#63e1d3"
        />
        <text
          x="450"
          y="47"
          textAnchor="middle"
          fill="#aef7d7"
          fontSize="16"
          fontWeight="700"
        >
          RETORNO À BASE
        </text>
        <rect
          x="376"
          y="558"
          width="148"
          height="44"
          rx="18"
          fill="#243151"
          stroke="#9facd3"
        />
        <text
          x="450"
          y="584"
          textAnchor="middle"
          fill="#fff"
          fontSize="16"
          fontWeight="700"
        >
          PARTIDA
        </text>
        {game.players.map((p, i) => {
          const pt = location(p.route, p.position),
            same = game.players.filter(
              (a) => a.route === p.route && a.position === p.position,
            ),
            index = same.findIndex((a) => a.id === p.id);
          return (
            <g
              key={p.id}
              transform={`translate(${pt.x + ((index % 3) - 1) * 9},${pt.y - Math.floor(index / 3) * 12 - 7})`}
              className="player-pin"
            >
              <title>
                {p.name}: {ROUTES[p.route]}, casa {p.position}
              </title>
              <circle
                r={p.id === game.me?.id ? 14 : 11}
                fill={COLORS[p.route]}
                stroke="white"
                strokeWidth={p.id === game.me?.id ? 3 : 1}
              />
              <text
                textAnchor="middle"
                y="4"
                fontSize="11"
                fontWeight="bold"
                fill="#10172b"
              >
                {i + 1}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
