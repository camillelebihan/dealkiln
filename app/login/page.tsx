import { sendMagicLink } from './actions';

export const metadata = { title: 'Sign in — Dealkiln' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const { sent, error } = await searchParams;
  return (
    <main className="login">
      <div className="login-inner">
        <h1 className="display">
          Dealkiln<br />
          <em>deal</em> room
        </h1>
        <p className="lede">Startup database, deal-flow pipeline and ecosystem dashboard for the team.</p>
        {sent ? (
          <p className="notice">Check your inbox: we sent a sign-in link.</p>
        ) : (
          <form action={sendMagicLink} className="stack">
            <label className="field">
              <span>Work email</span>
              <input name="email" type="email" required autoComplete="email" placeholder="you@fund.com" />
            </label>
            <button className="btn">Send sign-in link →</button>
          </form>
        )}
        {error === 'not-on-team' && (
          <p className="notice">You are signed in, but this email is not on the team yet. Ask an admin to add it.</p>
        )}
        {error === 'link' && (
          <p className="notice">That sign-in link has expired or was already used. Each link works once: request a new one and open it in this browser.</p>
        )}
        {error === 'send' &&<p className="notice">The link could not be sent. Try again in a minute.</p>}
      </div>
    </main>
  );
}
