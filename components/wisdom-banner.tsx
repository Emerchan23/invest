"use client"

import { Card } from "@/components/ui/card"
import { Lightbulb } from "lucide-react"
import { useEffect, useState } from "react"
import { getRandomQuote } from "@/lib/wisdom-quotes"

interface WisdomQuote {
  text: string
  author: string
  type: "buy" | "sell" | "hold"
  context: string
}

export function WisdomBanner() {
  const [quote, setQuote] = useState<WisdomQuote | null>(null)

  useEffect(() => {
    setQuote(getRandomQuote())
  }, [])

  if (!quote) return null

  const bgColors = {
    buy: "from-chart-2/5 to-chart-2/10 border-chart-2/30",
    sell: "from-chart-3/5 to-chart-3/10 border-chart-3/30",
    hold: "from-primary/5 to-primary/10 border-primary/30",
  }

  return (
    <Card className={`bg-gradient-to-r ${bgColors[quote.type]} border-2 overflow-hidden`}>
      <div className="p-6 flex gap-4">
        <div className="flex-shrink-0">
          <Lightbulb className="w-6 h-6 text-primary mt-1" />
        </div>
        <div className="flex-1">
          <div className="flex items-start gap-2 mb-2">
            {/* Assuming 'Quote' icon is still needed, you might want to import it separately or use another icon */}
            <div className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0">“</div>
            <p className="italic text-base font-medium leading-relaxed text-foreground">{quote.text}</p>
          </div>
          <div className="ml-6 space-y-1">
            <p className="text-sm text-muted-foreground">— {quote.author}</p>
            <p className="text-xs text-muted-foreground bg-muted/30 inline-block px-2 py-1 rounded">{quote.context}</p>
          </div>
        </div>
      </div>
    </Card>
  )
}
