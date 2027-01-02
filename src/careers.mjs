// The careers pages: chooser, the two internship pages and the thank-you page. Every word is in the HTML.
import { TEL, TEL_T, ADDRESS, esc, pic } from './lib.mjs';

const INTERN = {
  office: { h1: ['Creative', 'media', 'intern,', 'Kalyan', 'office'], short: 'office', place: 'Kalyan office', title: 'Creative Media Internship in Kalyan | Brandspace', description: 'Apply for the office internship in creative media at Brandspace in Kalyan: content, design, reels and social media. Age 18 and over.',
    lead: 'Brandspace is a marketing agency in Kalyan. We are looking for an intern for creative media work at our office: content, design, reels and social media.',
    where: `At our office: ${esc(ADDRESS)}. The office is open Monday to Saturday, 10 am to 8 pm.`, other: ['online', 'Cannot come to Kalyan? See the online internship'] },
  online: { h1: ['Creative', 'media', 'intern,', 'online'], short: 'online', place: 'Online', title: 'Online Creative Media Internship | Brandspace', description: 'Apply for the online internship in creative media at Brandspace: content, design, reels and social media from where you are. Age 18 and over.',
    lead: 'Brandspace is a marketing agency in Kalyan, India. We are looking for an online intern for creative media work: content, design, reels and social media.',
    where: 'Online, from where you are. You do not need to come to our office.', other: ['office', 'Near Kalyan? See the office internship'] },
};
const at = mode => `/careers/creative-media-intern-${mode}/`;
const PAGE = { css: ['careers.css'], js: ['careers.js'], cls: 'cx' };

// headline: each word rises on its own; the last one sits on the lilac mark
const kinetic = words => `<h1 class="kin">${words.map((w, i) => `<span class="w"><span style="--i:${i}"${i === words.length - 1 ? ' class="hl"' : ''}>${w}</span></span>`).join(' ')}</h1>`;
const logo = `<div class="logo3d" data-logo>${pic('hero-logo', 1200, 1200, 'The Brandspace logo in 3D', { widths: [800, 1200], sizes: '(max-width:900px) 78vw, 42vw', eager: true })}<canvas aria-hidden="true"></canvas></div>`;
const chips = '<ul class="chips" aria-hidden="true"><li>Reels</li><li>Design</li><li>Content</li><li>Social</li></ul>';
const band = () => { const row = '<span>Content</span><span>Design</span><span>Reels</span><span>Social media</span>'; return `<div class="band" aria-hidden="true" data-band><div class="band-a">${row}${row}${row}</div><div class="band-b">${row}${row}${row}</div></div>`; };
const questions = `Call or WhatsApp <a class="nb" href="tel:${TEL}">${TEL_T}</a>.`;

export const careersPage = () => ({
  ...PAGE, title: 'Careers: Creative Media Internship | Brandspace', description: 'Creative media internships at Brandspace, a marketing agency in Kalyan. Choose the office internship or the online internship and apply.',
  trail: [['Home', '/'], ['Careers', '/careers/']],
  body: `<section class="c-hero wrap"><div class="c-copy">${kinetic(['Creative', 'media', 'internship'])}<p class="lead">Brandspace is a marketing agency in Kalyan. We are looking for interns for creative media work: content, design, reels and social media. There are two ways to do it. Choose the one that suits you.</p><div class="acts"><a class="btn" href="#choose">Choose yours</a></div></div><div class="c-art">${logo}${chips}</div></section>
${band()}
<section class="sec wrap" id="choose"><ul class="ways">
<li class="way rv" data-tilt><h2><a href="${at('office')}">Office internship in Kalyan</a></h2><p>You work at our office in Kalyan West, opposite the railway station. Open to anyone aged 18 or over.</p><span class="arrow" aria-hidden="true">&#8594;</span></li>
<li class="way dark rv" data-tilt><h2><a href="${at('online')}">Online internship</a></h2><p>You work from where you are. Open to anyone aged 18 or over.</p><span class="arrow" aria-hidden="true">&#8594;</span></li>
</ul></section>
<section class="sec wrap"><h2 class="sub-h rv">How to apply</h2><p class="lead rv">Open one of the two pages, sign in with Google and build your profile. You can have one application at a time. Questions: ${questions}</p></section>`,
});

const G = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.2 3.5-8.8Z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8L20 3.2A12 12 0 0 0 1.3 6.6l4 3.1C6.2 6.9 8.9 4.8 12 4.8Z"/></svg>';

const apply = (mode, m) => `<section class="apply" id="apply" data-apply data-mode="${mode}"><div class="wrap">
<div class="apply-h"><h2 class="rv">Build your profile</h2><p class="rv">Apply for the ${m.short} internship. One application for each Google account. You can sign in again to see or change it.</p><p class="need">A profile photo is required. Keep one ready.</p></div>
<p class="say-a" role="status" hidden></p>
<div class="signin" data-signin>
<div class="pcard ghost" aria-hidden="true"><div class="cover"></div><div class="ava"></div><i></i><i></i><i></i></div>
<div><a class="g" href="/api/careers/google?mode=${mode}">${G}Sign in with Google</a><p class="small">We read your name and email from Google. See the <a href="/privacy-policy/#applicants">privacy policy</a>.</p><noscript><p class="small">The form needs JavaScript. Please switch it on, or WhatsApp us.</p></noscript></div>
</div>
<form class="builder" novalidate hidden>
<div class="pcard">
<div class="cover" aria-hidden="true"></div>
<div class="ava" aria-hidden="true"><img data-preview width="128" height="128" alt="" hidden><span data-initial>+</span></div>
<div class="pbody"><p class="pname" data-live="name">Your name</p><p class="prole">Creative Media Intern applicant</p><p class="pplace">${m.place}</p><p class="pabout" data-live="about">A few words about you will show here.</p><ul class="ptags"><li data-live="age" hidden></li><li data-live="portfolio" hidden></li></ul></div>
<p class="who">Signed in as <b data-email></b> <button type="button" class="link" data-out>Sign out</button></p>
</div>
<div class="panel">
<div data-view hidden><p class="done-k">Application sent</p><h3>Your profile is with us.</h3><p data-view-note>You can change it whenever you like.</p><button class="btn" type="button" data-edit>Edit</button></div>
<div data-steps>
<h3 class="form-h">Your details</h3><p class="hint">Fill in everything, then send once. Only the portfolio link and the last tick box are optional.</p>
<div class="fields">
<div class="f"><p class="lbl" id="a-photo-l">Profile photo <b>Required</b></p><input id="a-photo" class="vh" type="file" accept="image/jpeg,image/png,image/webp" aria-required="true" aria-labelledby="a-photo-l a-photo-t"><label class="drop" for="a-photo"><span class="thumb" aria-hidden="true"><img data-thumb width="72" height="72" alt="" hidden><span>+</span></span><span><b id="a-photo-t">Add your photo</b><small>JPG, PNG or WebP. We crop it to a square.</small></span></label></div>
<div class="f"><label for="a-name">Your name</label><input id="a-name" name="name" autocomplete="name" required maxlength="80"></div>
<div class="f"><label for="a-tel">Phone or WhatsApp</label><input id="a-tel" name="phone" type="tel" autocomplete="tel" required maxlength="24"></div>
<div class="f"><label for="a-age">Age</label><input id="a-age" name="age" type="number" inputmode="numeric" min="18" max="99" required></div>
<div class="f"><label for="a-link">Portfolio link (optional)</label><input id="a-link" name="portfolio" type="url" maxlength="300" placeholder="https://"></div>
<div class="f"><label for="a-about">About yourself</label><textarea id="a-about" name="about" required maxlength="1500" placeholder="What you like making, what you have tried, and why you want this."></textarea></div>
<input type="hidden" name="mode" value="${mode}">
<div class="pick"><label><input type="checkbox" name="consent" required> I agree that Brandspace may store these details to consider my application.</label><label><input type="checkbox" name="team"> If I am selected, show my name and photo on the Brandspace About page. (Optional)</label></div>
</div>
<p class="err" role="alert" hidden></p>
<div class="nav-b"><button class="btn" type="submit">Send application</button></div>
</div></div>
</form>
</div></section>`;

export const internPage = mode => { const m = INTERN[mode]; return {
  ...PAGE, title: m.title, description: m.description, trail: [['Home', '/'], ['Careers', '/careers/'], [m.h1.join(' '), at(mode)]],
  body: `<section class="c-hero wrap"><div class="c-copy">${kinetic(m.h1)}<p class="lead">${m.lead}</p><div class="acts"><a class="btn" href="#apply">Apply now</a><a class="go" href="${at(m.other[0])}">${m.other[1]}</a></div></div><div class="c-art">${logo}${chips}</div></section>
${band()}
<section class="sec wrap"><p class="say-big" data-words>You will work on content, design, reels and social media with a marketing agency in Kalyan.</p></section>
<section class="sec wrap"><h2 class="sub-h rv">About the internship</h2><ul class="tiles-c">
<li class="rv" data-tilt><h3>The work</h3><p>Creative media: content, design, reels and social media.</p></li>
<li class="rv" data-tilt><h3>Where you work</h3><p>${m.where}</p></li>
<li class="rv" data-tilt><h3>Who can apply</h3><p>Anyone aged 18 or over. You need a Google account to send the form.</p></li>
<li class="rv" data-tilt><h3>Questions</h3><p>${questions}</p></li>
</ul></section>
${apply(mode, m)}`,
}; };

export const thanksPage = () => ({
  ...PAGE, noindex: true, title: 'Thank you for applying | Brandspace', description: 'Your application has reached Brandspace.',
  body: `<section class="thanks wrap"><div class="burst" aria-hidden="true">${'<i></i>'.repeat(14)}</div>${logo}
${kinetic(['Thank', 'you'])}<p class="lead">Your application has reached us.</p>
<ol class="next"><li class="rv"><h2>It is saved</h2><p>The Brandspace team can read your profile.</p></li><li class="rv"><h2>If we want to talk</h2><p>We will use the phone number or email you gave.</p></li><li class="rv"><h2>Want to change something?</h2><p>Sign in again on the same page and press Edit. Applications we do not select are deleted 2 months after your last change.</p></li></ol>
<div class="acts"><a class="btn" href="/">Go to the home page</a><a class="go" href="/careers/" data-back-to>See your application</a></div></section>`,
});
