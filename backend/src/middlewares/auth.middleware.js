import jwt from 'jsonwebtoken'

export function authUser(req, res, next) {
  try {
    const { userId, role } = jwt.verify(req.cookies.token, process.env.JWT_SECRET)
    req.user = { id: userId, role }
  } catch {
    return res.status(401).json({ message: 'Please log in to continue' })
  }
  next()
}

export const allowRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: "You don't have access to this" })
  }
  next()
}
