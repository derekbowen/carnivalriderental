# Job board

Founder, 2027-01-02: "Build the job board" and "you should build a website that says like carnivals are hiring". Code: `src/lib/jobs`, `src/components/jobs`, `src/app/jobs`, `src/app/api/jobs`. Tests: `tests/jobs.test.ts`, `e2e/jobs.spec.ts`.

## Where the jobs come from

1. **Official job orders** (`feed.ts`). A show that wants to bring seasonal workers in from abroad (H-2B) has to offer the jobs in the U.S. first. The Department of Labor puts every order on SeasonalJobs.dol.gov and publishes them as a daily file made for other job sites ([feeds](https://seasonaljobs.dol.gov/feeds)): `https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2b/YYYY-MM-DD`, each with the orders accepted in the 20 days before. We read the files of today and 20, 40 and 60 days ago, once a day, from the site's own schedule (`/api/jobs/scan`, `cloudflare/worker.ts`).
   - `readOrder` takes carnival work only: the words carnival, amusement ride or mobile concession, in a business of that trade.
   - Kept: kind of work, pay, number of openings, hours, season, town and state, whether it travels, whether they give or help find a place to sleep, and the address of the government's page. **Not kept:** the employer's name, people, phone numbers and email addresses. The job page links to the government's page, where they are.
   - Open until 21 days before the start: until then the employer has to hire any qualified U.S. worker who applies ([20 CFR 655.20(t)](https://www.ecfr.gov/current/title-20/section-655.20)).
   - No JobPosting data: Google wants it only on pages where people can apply.
   - A file that can't be read changes nothing; the team gets one email and the site tries again every hour.
2. **Ads placed with us** (`own.ts`, `/jobs/post`): free. Pay is required. The team gets an email with a private link and puts the ad up or says no; the employer gets a private link to take it down. Sixty days, then it ends by itself. The employer's name, phone and email are never on the page. People apply on the ad, and the answers go to the employer's email (`job_applications` keeps a copy). These pages carry JobPosting data; an employer who leaves the company name out is "confidential", Google's own word.

## Say no to an ad that

asks people for money, isn't paid, picks people by race, sex, age, religion or where their family is from, or isn't work at a show, fair, park or food stand.

## Who wants to work

"Find a carnival job" in the form everybody fills in and the sign-up box, and "Put my name down" on the job board: table `email_signups`, kind `work`, its own Emailit list. Nobody passes their name on to an employer without asking them first.

## Database

`jobs`, `job_posters`, `job_applications` (`src/lib/access/schema.sql`, rights in `site-login.sql`): made by a Supabase migration before the release. Closed jobs keep their page, say so, and leave the search engines.
