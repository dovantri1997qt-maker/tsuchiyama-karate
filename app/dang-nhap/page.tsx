import LoginForm from './LoginForm';

export default function LoginPage({ searchParams }: { searchParams: { loi?: string } }) {
  const linkError = searchParams?.loi === 'lien-ket-khong-hop-le';
  return (
    <div>
      {linkError && (
        <p className="max-w-sm mx-auto mt-6 text-sm text-danger text-center">
          Liên kết đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.
        </p>
      )}
      <LoginForm />
    </div>
  );
}
