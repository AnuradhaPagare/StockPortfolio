"use client"

import { useEffect, useState } from "react"
import holdings from "./portfolio_clean.json"

type Holding = {
  symbol: string
  name: string
  sector: string
  purchasePrice: number
  quantity: number
}

export default function Page() {
  const data = holdings as Holding[]

  const [market, setMarket] = useState<Record<string, number | null>>({})
  const [updated, setUpdated] = useState<Date | null>(null)

  async function fetchMarket() {
    const symbols = data.map(h => h.symbol)

    const res = await fetch("http://localhost:4000/market", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ symbols })
    })

    const json = await res.json()
    setMarket(json.cmp || {})
    setUpdated(new Date())
  }

  useEffect(() => {
    fetchMarket()
    const id = setInterval(fetchMarket, 15000)
    return () => clearInterval(id)
  }, [])

  const totalInvestment = data.reduce(
    (s, h) => s + h.purchasePrice * h.quantity,
    0
  )

  const totalPresent = data.reduce((s, h) => {
    const cmp = market[h.symbol]
    if (!cmp) return s
    return s + cmp * h.quantity
  }, 0)

  const totalGain = totalPresent - totalInvestment

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <h1 className="text-3xl font-bold mb-6">
        Portfolio Dashboard (Live)
      </h1>

      {updated && (
        <p className="text-sm text-gray-500 mb-4">
          Updated: {updated.toLocaleTimeString()}
        </p>
      )}

      {/* summary cards */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        <Card title="Investment" value={totalInvestment} />
        <Card title="Present Value" value={totalPresent} />
        <Card title="Gain/Loss" value={totalGain} colored />
      </div>

      {/* table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <Th>Stock</Th>
              <Th>Qty</Th>
              <Th>Buy Price</Th>
              <Th>Investment</Th>
              <Th>Portfolio %</Th>
              <Th>CMP</Th>
              <Th>Present</Th>
              <Th>Gain/Loss</Th>
            </tr>
          </thead>

          <tbody>
            {data.map(h => {
              const inv = h.purchasePrice * h.quantity
              const cmp = market[h.symbol]
              const present = cmp ? cmp * h.quantity : null
              const gain = present ? present - inv : null
              const weight = (inv / totalInvestment) * 100

              return (
                <tr key={h.symbol} className="border-t">
                  <Td>{h.name}</Td>
                  <Td>{h.quantity}</Td>
                  <Td>{h.purchasePrice}</Td>
                  <Td>{inv.toFixed(2)}</Td>
                  <Td>{weight.toFixed(2)}%</Td>
                  <Td>{cmp ?? "-"}</Td>
                  <Td>{present?.toFixed(2) ?? "-"}</Td>

                  <Td
                    className={
                      gain == null
                        ? ""
                        : gain >= 0
                        ? "text-green-600 font-semibold"
                        : "text-red-600 font-semibold"
                    }
                  >
                    {gain?.toFixed(2) ?? "-"}
                  </Td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Card({
  title,
  value,
  colored
}: {
  title: string
  value: number
  colored?: boolean
}) {
  const color =
    colored
      ? value >= 0
        ? "text-green-600"
        : "text-red-600"
      : "text-gray-900"

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h3 className="text-sm text-gray-500">{title}</h3>
      <p className={`text-2xl font-bold ${color}`}>
        {value.toFixed(2)}
      </p>
    </div>
  )
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="text-left px-4 py-3 font-semibold text-gray-700">
      {children}
    </th>
  )
}

function Td({ children, className="" }: any) {
  return (
    <td className={`px-4 py-2 ${className}`}>
      {children}
    </td>
  )
}
