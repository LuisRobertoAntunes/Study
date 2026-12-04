/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: require('./package.json').version,
  },
  experimental: {
    // Desativa o Turbopack explicitamente
    // Isso é necessário para resolver problemas de compatibilidade com certas bibliotecas
    // como chart.js e react-chartjs-2, que podem não ser totalmente compatíveis com o Turbopack ainda.
    // Se você precisar do Turbopack no futuro, pode remover esta linha.
  },
  images: {
    domains: ['cdn.tecconcursos.com.br', 'files.manuscdn.com'],
  },
  transpilePackages: ['uuid'],
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

module.exports = nextConfig;
