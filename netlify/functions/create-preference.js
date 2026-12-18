import store from './store.mjs'

// Solo el backend construye el cuerpo a partir del catálogo y el pedido persistido.
export async function createPreference(body) {
  const response = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
      "Content-Type": "application/json"
    },
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify(body)
  })
  if (!response.ok) {
    console.error("Mercado Pago rechazó la preferencia", response.status)
    throw new Error("Error de preferencia")
  }
  const {init_point, sandbox_init_point} = await response.json()
  return {init_point, sandbox_init_point}
}

export default async function handler(request, context) {
  if (request.method !== "POST") {
    return Response.json({error:"Usá POST"}, {status:405, headers:{Allow:"POST"}})
  }
  return store(request, context, createPreference)
}

