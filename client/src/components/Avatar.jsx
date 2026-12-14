// Profile photo, or the user's initials if there is no photo
export default function Avatar({ user, size = 40 }) {
  const initials = (user?.name || user?.email || '?')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {user?.avatar ? <img src={user.avatar} alt="" /> : initials}
    </div>
  );
}
