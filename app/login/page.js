import LoginForm from "./components/LoginForm";

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen w-full items-center justify-center bg-[#f8fafc] px-4 py-10 sm:px-6">
      {/* Soft ambient grid pattern */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:24px_24px] opacity-70"
        aria-hidden="true"
      />
      <LoginForm />
    </main>
  );
}