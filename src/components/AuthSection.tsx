type AuthSectionProps = {
  email: string
  password: string
  userEmail: string | null
  isLoggedIn: boolean
  isSigningUp: boolean
  isSigningIn: boolean
  isSigningOut: boolean
  onEmailChange: (value: string) => void
  onPasswordChange: (value: string) => void
  onSignUp: () => void
  onSignIn: () => void
  onSignOut: () => void
}

export function AuthSection({
  email,
  password,
  userEmail,
  isLoggedIn,
  isSigningUp,
  isSigningIn,
  isSigningOut,
  onEmailChange,
  onPasswordChange,
  onSignUp,
  onSignIn,
  onSignOut,
}: AuthSectionProps) {
  return (
    <div
      style={{
        display: 'grid',
        gap: '10px',
        marginBottom: '16px',
      }}
    >
      <div
        style={{
          padding: '12px 14px',
          border: '1px solid var(--app-border)',
          borderRadius: '12px',
          background: 'var(--app-surface-soft)',
        }}
      >
        <strong style={{ display: 'block', marginBottom: '6px', color: 'var(--app-text)' }}>
          현재 로그인 상태
        </strong>
        <div style={{ color: 'var(--app-muted)', lineHeight: 1.5 }}>
          {isLoggedIn ? (
            <>
              <div>로그인됨</div>
              <div>{userEmail}</div>
            </>
          ) : (
            <div>로그아웃 상태</div>
          )}
        </div>
      </div>

      {!isLoggedIn ? (
        <>
          <p style={{ margin: 0, color: 'var(--app-muted)', lineHeight: 1.5 }}>
            로그인 후 캘린더를 사용할 수 있습니다.
          </p>

          <input
            type="email"
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
            placeholder="이메일"
            style={{
              minHeight: '44px',
              padding: '10px 12px',
              borderRadius: '10px',
              border: '1px solid var(--app-border)',
              background: 'var(--app-input-bg)',
              color: 'var(--app-text)',
            }}
          />

          <input
            type="password"
            value={password}
            onChange={(event) => onPasswordChange(event.target.value)}
            placeholder="비밀번호"
            style={{
              minHeight: '44px',
              padding: '10px 12px',
              borderRadius: '10px',
              border: '1px solid var(--app-border)',
              background: 'var(--app-input-bg)',
              color: 'var(--app-text)',
            }}
          />
        </>
      ) : null}

      <div
        style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        {!isLoggedIn ? (
          <>
            <button
              type="button"
              onClick={onSignUp}
              disabled={isSigningUp}
              style={{
                minHeight: '44px',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid var(--app-border)',
                background: 'var(--app-button-bg)',
                color: 'var(--app-text)',
                cursor: isSigningUp ? 'default' : 'pointer',
              }}
            >
              {isSigningUp ? '회원가입 중...' : '회원가입'}
            </button>

            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              style={{
                minHeight: '44px',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid var(--app-border)',
                background: 'var(--app-button-bg)',
                color: 'var(--app-text)',
                cursor: isSigningIn ? 'default' : 'pointer',
              }}
            >
              {isSigningIn ? '로그인 중...' : '로그인'}
            </button>
          </>
        ) : null}

        <button
          type="button"
          onClick={onSignOut}
          disabled={!isLoggedIn || isSigningOut}
          style={{
            minHeight: '44px',
            padding: '10px 14px',
            borderRadius: '10px',
            border: '1px solid var(--app-border)',
            background: 'var(--app-button-bg)',
            color: 'var(--app-text)',
            cursor: !isLoggedIn || isSigningOut ? 'default' : 'pointer',
          }}
        >
          {isSigningOut ? '로그아웃 중...' : '로그아웃'}
        </button>
      </div>
    </div>
  )
}
