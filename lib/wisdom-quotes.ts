export const motivationalQuotes = [
  {
    text: "Seja ganancioso quando outros têm medo e tenha medo quando outros são gananciosos.",
    author: "Warren Buffett",
    type: "buy" as const,
    context: "Momento de comprar quando o mercado está em pânico",
  },
  {
    text: "O momento para comprar é quando o sangue está na rua.",
    author: "Baron Rothschild",
    type: "buy" as const,
    context: "Grandes oportunidades surgem após quedas de mercado",
  },
  {
    text: "Venda quando todos falam bem, compre quando todos falam mal.",
    author: "Sabedoria Popular",
    type: "sell" as const,
    context: "Controle emocional é essencial para o sucesso",
  },
  {
    text: "Os piores momentos para investir geralmente resultam nos melhores investimentos.",
    author: "Peter Lynch",
    type: "buy" as const,
    context: "Medo é oportunidade disfarçada",
  },
  {
    text: "Ganhe dinheiro dormindo enquanto o mercado valoriza sua carteira.",
    author: "Investimento Passivo",
    type: "hold" as const,
    context: "Paciência e consistência vençem a especulação",
  },
  {
    text: "A diversificação é a proteção contra ignorância.",
    author: "Sabedoria Financeira",
    type: "hold" as const,
    context: "Não coloque todos os ovos na mesma cesta",
  },
  {
    text: "Invista em múltiplas etapas para suavizar o preço médio.",
    author: "DCA Strategy",
    type: "buy" as const,
    context: "Nunca saberemos o topo nem o fundo do mercado",
  },
  {
    text: "Realize seus lucros parcialmente quando o ativo sobe muito.",
    author: "Gestão de Risco",
    type: "sell" as const,
    context: "Lucro realizado é lucro na bolsa, não no papel",
  },
]

export function getRandomQuote() {
  return motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]
}

export function getQuoteByType(type: "buy" | "sell" | "hold") {
  const filtered = motivationalQuotes.filter((q) => q.type === type)
  return filtered[Math.floor(Math.random() * filtered.length)]
}
