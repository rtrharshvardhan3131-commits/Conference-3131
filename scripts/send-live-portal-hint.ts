import nodemailer from "nodemailer"

const email = "rtr.harshvardhan3131@gmail.com"
const live = "https://rotaractsovereignsummit.org"

async function main() {
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replaceAll(" ", "")
  if (!pass) throw new Error("GMAIL_APP_PASSWORD missing")

  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: email, pass },
  })

  const info = await transport.sendMail({
    from: { name: "Rotaract District 3131", address: email },
    to: email,
    subject: "SOVEREIGN Summit · open the live portal (not localhost)",
    text: [
      "Magic links still open localhost:3000 because Supabase Site URL is set to that.",
      "",
      "Open the live site directly for now:",
      `${live}/login`,
      `${live}/delegate`,
      "",
      "Fix in Supabase → Authentication → URL Configuration:",
      `Site URL = ${live}`,
      `Redirect URLs add: ${live}/auth/callback`,
      "",
      "After that, welcome-email portal buttons will open rotaractsovereignsummit.org.",
    ].join("\n"),
    html: `
      <p>Magic links still open <strong>localhost:3000</strong> because Supabase <em>Site URL</em> is set to that.</p>
      <p>Open the live site directly for now:</p>
      <p>
        <a href="${live}/login">${live}/login</a><br/>
        <a href="${live}/delegate">${live}/delegate</a>
      </p>
      <p>In Supabase → Authentication → URL Configuration set:</p>
      <ul>
        <li>Site URL = <code>${live}</code></li>
        <li>Redirect URLs add <code>${live}/auth/callback</code></li>
      </ul>
      <p>After that, welcome-email portal buttons will open rotaractsovereignsummit.org.</p>
    `,
  })

  console.log(JSON.stringify({ ok: true, messageId: info.messageId, live }, null, 2))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
