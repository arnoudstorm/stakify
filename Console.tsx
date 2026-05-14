import { Book } from 'lucide-react';
import { motion } from 'motion/react';

export default function Docs() {
  return (
    <div className="pt-32 pb-16 px-12 max-w-4xl mx-auto flex gap-12">
      <div className="w-64 hidden md:block">
        <h3 className="font-bold text-white mb-4 text-sm uppercase tracking-wider">Getting Started</h3>
        <ul className="space-y-3 text-sm text-text-muted">
          <li className="text-primary font-medium">Introduction</li>
          <li className="hover:text-white cursor-pointer transition-colors">Quickstart</li>
          <li className="hover:text-white cursor-pointer transition-colors">CLI Reference</li>
        </ul>
        <h3 className="font-bold text-white mt-8 mb-4 text-sm uppercase tracking-wider">Guides</h3>
        <ul className="space-y-3 text-sm text-text-muted">
          <li className="hover:text-white cursor-pointer transition-colors">Deploying Discord Bots</li>
          <li className="hover:text-white cursor-pointer transition-colors">Hosting React Apps</li>
          <li className="hover:text-white cursor-pointer transition-colors">Custom Domains</li>
        </ul>
      </div>
      <div className="flex-1">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="flex items-center gap-3 mb-6">
            <Book className="w-8 h-8 text-primary" />
            <h1 className="font-display text-4xl font-extrabold text-white">Introduction</h1>
          </div>
          <div className="prose prose-invert max-w-none text-text-muted leading-relaxed space-y-6">
            <p>
              Welcome to the Stackify documentation. Stackify is a modern hosting platform tailored for Discord Bots, APIs, and Web Applications. Our global edge network ensures your projects run close to your users, with the lowest possible latency.
            </p>
            <h2 className="text-2xl font-bold text-white mt-12 mb-4">Why Stackify?</h2>
            <p>
              Traditional VPS hosting requires hours of setup, maintenance, and security patching. Stackify abstracts the infrastructure, letting you focus entirely on your code.
            </p>
            <div className="bg-surface-active border border-border-light p-6 rounded-xl text-sm">
              <span className="text-primary font-bold mr-2">Note:</span> 
              The CLI is currently in open beta. Some features may change before the stable v1.0 release.
            </div>

            <div className="mt-12 flex flex-col gap-4">
              <h3 className="font-bold text-white text-sm uppercase tracking-wider">Join our Community</h3>
              <div className="flex items-center gap-6">
                <a href="https://x.com/ArtimonOff" target="_blank" rel="noopener noreferrer" className="text-text-muted hover:text-white transition-colors flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 22.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                  <span className="text-sm font-medium">Twitter/X</span>
                </a>
                <a href="https://discord.gg/t2vn5eaAUx" target="_blank" rel="noopener noreferrer" className="text-text-muted hover:text-white transition-colors flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                     <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
                  </svg>
                  <span className="text-sm font-medium">Discord</span>
                </a>
                <a href="https://www.instagram.com/stackifyhosting?igsh=MXF5aXljZzg4eWlhYg==" target="_blank" rel="noopener noreferrer" className="text-text-muted hover:text-white transition-colors flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm font-medium">Instagram</span>
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
