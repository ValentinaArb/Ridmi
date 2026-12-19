import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
    const token = req.cookies?.ridmi_token;
    if (!token) {
        return res.status(401).json({ error: "Iniciá sesión para continuar." });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        if (typeof payload === "string" || !payload.sub) {
            return res.status(401).json({ error: "La sesión no es válida." });
        }
        req.user = { id: payload.sub };
        return next();
    } catch {
        return res.status(401).json({ error: "La sesión venció o no es válida." });
    }
}

export function requireSelf(req, res, next) {
    const targetId = req.params.id || req.params.idUsuario;
    if (targetId !== req.user.id) {
        return res.status(403).json({ error: "No tenés permiso para modificar este usuario." });
    }
    return next();
}
