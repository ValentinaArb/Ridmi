import "dotenv/config";
import mongoose from "mongoose";

const { default: app } = await import("./app.js");
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
    throw new Error("Definí MONGODB_URI para iniciar el servidor.");
}
if (!process.env.JWT_SECRET) {
    throw new Error("Definí JWT_SECRET para iniciar el servidor.");
}

await mongoose.connect(mongoUri);

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`RIDMI API escuchando en el puerto ${port}`);
});