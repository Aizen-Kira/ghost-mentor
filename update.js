const fs = require('fs');
const path = require('path');
const filePath = path.resolve('app/results/page.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add staggered container
content = content.replace(
  '<div className="relative mx-auto max-w-[1500px] space-y-8">',
  `<motion.div
        initial="hidden"
        animate="show"
        variants={{
          hidden: { opacity: 0 },
          show: { opacity: 1, transition: { staggerChildren: 0.1 } }
        }}
        className="relative mx-auto max-w-[1500px] space-y-8"
      >`
);
// replace closing div
content = content.replace(
  '      </div>\n    </main>',
  '      </motion.div>\n    </main>'
);

// 2. Replace sections with motion.section
content = content.replace(
  /<section className="(.*?)"/g,
  '<motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } } }} className="$1 glass-panel"'
);
content = content.replace(/<\/section>/g, '</motion.section>');

// 3. Clean up section classes
content = content.replace(/className="(.*?)border border-\[var\(--border\)\] bg-transparent(.*?) glass-panel"/g, 'className="$1glass-panel$2"');

// 4. Replace sub-cards
content = content.replace(/className="rounded-none border border-\[var\(--border\)\] bg-transparent /g, 'className="glass-card ');
content = content.replace(/className="rounded-none border border-\[var\(--border\)\] bg-\[var\(--bg-surface\)\] /g, 'className="glass-card bg-black/20 ');
content = content.replace(/className="rounded-none border border-\[var\(--accent\)\]\/50 bg-\[var\(--accent-glow\)\] /g, 'className="glass-card border-[var(--accent)]/50 bg-[var(--accent-glow)] shadow-[0_0_24px_rgba(59,125,216,0.15)] ');
content = content.replace(/className="rounded-none border border-\[var\(--danger\)\]\/50 bg-\[var\(--danger\)\]\/10 /g, 'className="glass-card border-[var(--danger)]/50 bg-[var(--danger)]/10 shadow-[0_0_24px_rgba(226,75,74,0.15)] ');
content = content.replace(/className="rounded-none border border-\[var\(--warning\)\]\/50 bg-\[var\(--warning\)\]\/10 /g, 'className="glass-card border-[var(--warning)]/50 bg-[var(--warning)]/10 shadow-[0_0_24px_rgba(239,159,39,0.15)] ');
content = content.replace(/className="rounded-none border border-\[var\(--success\)\]\/50 bg-\[var\(--success\)\]\/10 /g, 'className="glass-card border-[var(--success)]/50 bg-[var(--success)]/10 shadow-[0_0_24px_rgba(29,158,117,0.15)] ');

// 5. Enhance score glow
content = content.replace(
  '<p className="text-[80px] font-light leading-none tabular-nums" style={{ fontWeight: 200 }}>',
  '<p className="text-[80px] font-light leading-none tabular-nums drop-shadow-[0_0_32px_rgba(59,125,216,0.5)]" style={{ fontWeight: 200 }}>'
);
content = content.replace(
  '<p className="mt-3 text-5xl font-light tabular-nums text-[var(--text-primary)]">',
  '<p className="mt-3 text-5xl font-light tabular-nums text-[var(--text-primary)] drop-shadow-[0_0_20px_rgba(59,125,216,0.4)]">'
);

fs.writeFileSync(filePath, content);
console.log('Update complete');
