/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Accès depuis un téléphone du même Wi-Fi (npm run editor:reseau) : Next.js bloque sinon les
  // ressources de développement demandées depuis une autre adresse que celle du PC.
  // 127.0.0.1 : l'éditeur ouvert sur le PC lui-même (écouter sur 0.0.0.0 fait de 127.0.0.1 une autre
  // origine, bloquée sinon). 192.168.1.66 : adresse IPv4 du PC sur le Wi-Fi (ipconfig), à mettre à
  // jour si la box en attribue une autre.
  allowedDevOrigins: ["127.0.0.1", "192.168.1.66"],
};

module.exports = nextConfig;
