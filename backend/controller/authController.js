import { AuthService } from "../service/authService.js";

const cookieSettings = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"
});

export class AuthController {
    constructor(service = new AuthService()) {
        this.service = service;
    }

    register = async (req, res, next) => {
        try {
            const result = await this.service.register(req.body);
            res.cookie("ridmi_token", result.token, cookieSettings());
            return res.status(201).json({ usuario: result.usuario });
        } catch (error) {
            return next(error);
        }
    };

    login = async (req, res, next) => {
        try {
            const result = await this.service.login(req.body);
            res.cookie("ridmi_token", result.token, cookieSettings());
            return res.status(200).json({ usuario: result.usuario });
        } catch (error) {
            return next(error);
        }
    };

    logout = (_req, res) => {
        const { maxAge, ...clearSettings } = cookieSettings();
        res.clearCookie("ridmi_token", clearSettings);
        return res.status(204).end();
    };

    me = async (req, res, next) => {
        try {
            const usuario = await this.service.findUser(req.user.id);
            return res.status(200).json({ usuario });
        } catch (error) {
            return next(error);
        }
    };
}
