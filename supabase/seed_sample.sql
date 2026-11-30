-- Mission Hub: fill the portal with a realistic working setup (8 weeks back, 8 weeks ahead).
-- Rows are flagged is_sample internally; remove everything with: select public.purge_sample_data();
set session_replication_role = replica;  -- no audit rows or triggers while loading

do $$
declare
  inst uuid[]; staff_id uuid; vols uuid[]; parents uuid[]; adults uuid[];
  u uuid; i int; j int; k int; c uuid; p uuid; s uuid; prog uuid; d date; wd int;
  kids uuid[] := '{}'; kid_age int[] := '{}';
  cohort_ids uuid[] := '{}'; cohort_min int[] := '{}'; cohort_max int[] := '{}';
  t_names text[];
  people text[][] := array[
    -- full name, role, phone
    ['Ngozi Eke','instructor','647-555-0142'],
    ['Daniel Osei','instructor','416-555-0187'],
    ['Grace Nwosu','instructor','647-555-0163'],
    ['Samuel Bakare','staff','416-555-0119'],
    ['Esther Mensah','volunteer','905-555-0134'],
    ['Michael Adebayo','volunteer','647-555-0178'],
    ['Ruth Okonkwo','volunteer','416-555-0156'],
    ['Joshua Williams','volunteer','905-555-0121'],
    ['Hannah Ibrahim','volunteer','647-555-0109'],
    ['Peter Okafor','parent','416-555-0145'],
    ['Folake Adeleke','parent','647-555-0192'],
    ['Chinedu Eze','parent','905-555-0117'],
    ['Abena Boateng','parent','416-555-0133'],
    ['Olumide Johnson','parent','647-555-0151'],
    ['Patricia Thomas','parent','416-555-0128'],
    ['Kemi Afolabi','parent','905-555-0166'],
    ['David Asante','parent','647-555-0170'],
    ['Tobi Fashola','learner','647-555-0184'],
    ['Precious Udo','learner','416-555-0112']
  ];
  kid_rows text[][] := array[
    -- parent index (1-based among parents), name, date of birth
    ['1','Daniel Okafor','2012-03-14'], ['1','Abigail Okafor','2014-09-02'],
    ['2','Tolu Adeleke','2010-06-21'], ['2','Ife Adeleke','2013-01-30'],
    ['3','Chidi Eze','2009-11-05'], ['3','Amara Eze','2015-04-18'],
    ['4','Kwame Boateng','2011-08-09'], ['4','Akosua Boateng','2014-02-27'],
    ['5','Seyi Johnson','2010-12-12'],
    ['6','Joel Thomas','2012-07-23'], ['6','Naomi Thomas','2009-05-16'],
    ['7','Bisi Afolabi','2011-03-03'], ['7','Femi Afolabi','2015-10-10'],
    ['8','Kofi Asante','2010-01-19'], ['8','Esi Asante','2013-06-06']
  ];
  groups text[][] := array[
    -- program slug, group name, weekday (0=Sun), start time, location, age min, age max, lead instructor index, topics
    ['bible-study','Sunday youth study · Ages 13 to 17','0','18:00','1780 Albion Rd','13','17','3','The call of Samuel|Faith that acts: James 2|Prayer that changes us|Ruth: loyalty and grace|Psalm 23 up close|The parable of the sower|Living as salt and light|Courage like Esther|Joseph forgives|Peter walks on water|The Good Samaritan|Wisdom from Proverbs|Daniel stands firm|The prodigal son|Love in 1 Corinthians 13|Jesus calms the storm'],
    ['ai-machine-learning','Stage 1 · Ages 13 to 17','6','10:00','1780 Albion Rd','13','17','2','What is AI?|Python: variables and types|Python: loops and lists|Functions and problem solving|Working with data tables|Charts that tell a story|What is a model?|Training a first classifier|Testing and accuracy|Fairness and bias|Image recognition basics|Chatbots and language|Responsible AI|Project planning|Project build day|Showcase'],
    ['cybersecurity','Stage 1 · Ages 13 to 17','6','13:00','1780 Albion Rd','13','17','2','How the internet works|Strong passwords and 2FA|Phishing: spot the fake|Networks and IP addresses|Linux command line 1|Linux command line 2|Permissions and users|Encryption basics|Safe browsing|Social engineering|Lab: scanning our own network|Lab: hardening a server|Incident response|Ethics and the law|Capture the flag practice|Capture the flag'],
    ['money-skills','Winter · Ages 13 to 17','6','11:30','1780 Albion Rd','13','17','1','Needs and wants|Building a first budget|Banking in Canada|Saving goals|Earning your first paycheque|Understanding your pay stub|Credit, simply explained|Avoiding debt traps|Smart shopping|Introduction to taxes|Investing basics|Giving and generosity|Scams and fraud|Planning for college costs|Budget challenge|Celebration and certificates'],
    ['money-skills','Young adults · Ages 18 to 25','3','19:00','Online','18','25','1','Your money story|Monthly budgeting|Banking and fees|Building credit|Student loans and OSAP|Renting your first place|Taxes and benefits|TFSA and RRSP basics|Emergency funds|Side income|Insurance basics|Avoiding scams|Investing basics|Goal setting|Review|Next steps'],
    ['pre-teen-explorers','Explorers · Ages 10 to 12','6','11:00','1780 Albion Rd','10','12','3','Welcome and teamwork|Coding with blocks|Kindness challenge|Build a mini robot|Money jars: save, spend, give|Stories of courage|Science of light|Design a poster|Internet safety|Bible heroes quiz|Make a game|Community helpers|Plant a seed|Showcase prep|Showcase|Celebration'],
    ['career-launch','January cohort · Ages 16 to 25','2','18:30','1780 Albion Rd','16','25','2','Know your strengths|Writing your résumé|Cover letters that work|Finding openings|Interview practice 1|Interview practice 2|Professional email|LinkedIn basics|Job shadow briefing|Job shadow debrief|College and university options|Applications and deadlines|First week at work|Workplace rights|Mock interviews|Graduation'],
    ['digital-design','Spring studio · Ages 13 to 17','4','18:30','Online','13','17','3','Design principles|Colour and type|Canva basics|Photo editing|Short-form video|Storyboarding|Editing a reel|Audio for video|Branding a cause|Poster project|Accessibility in design|Portfolio basics|Peer critique|Final project|Final project review|Showcase']
  ];
  g int; sess_ids uuid[]; tz text := 'America/Toronto'; first_day date; topics text[];
  lead uuid; second uuid; present boolean; n_sess int;
begin
  -- People (no passwords: these accounts cannot sign in)
  for i in 1..array_length(people,1) loop
    u := gen_random_uuid();
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            lower(replace(people[i][1],' ','.')) || '@members.anointedmission.ca', '',
            '{"provider":"email","providers":["email"],"sample":true}'::jsonb,
            jsonb_build_object('full_name', people[i][1]), now() - ((70 - i) || ' days')::interval, now());
    insert into public.profiles (id, full_name, phone, role, onboarded, is_sample, created_at)
    values (u, people[i][1], people[i][3], people[i][2]::public.app_role, true, true, now() - ((70 - i) || ' days')::interval);
    if people[i][2] = 'instructor' then inst := inst || u;
    elsif people[i][2] = 'staff' then staff_id := u;
    elsif people[i][2] = 'volunteer' then vols := vols || u;
    elsif people[i][2] = 'parent' then parents := parents || u;
    else adults := adults || u; end if;
  end loop;

  -- Children with guardian consent
  for i in 1..array_length(kid_rows,1) loop
    p := gen_random_uuid();
    u := parents[kid_rows[i][1]::int];
    insert into public.participants (id, account_id, full_name, date_of_birth, is_sample, created_at)
    values (p, u, kid_rows[i][2], kid_rows[i][3]::date, true, now() - interval '60 days');
    insert into public.consents (participant_id, guardian_id, guardian_name, relationship, emergency_contact, photo_consent, is_sample, created_at)
    select p, u, pr.full_name, case when i % 3 = 0 then 'Father' else 'Mother' end, pr.full_name || ', ' || pr.phone, i % 2 = 0, true, now() - interval '60 days'
    from public.profiles pr where pr.id = u;
    kids := kids || p; kid_age := kid_age || public.participant_age(kid_rows[i][3]::date);
  end loop;
  update public.participants set support_needs = 'Mild hearing loss; prefers to sit near the front.' where full_name = 'Abigail Okafor' and is_sample;
  update public.participants set support_needs = 'Uses a laptop from the loan program.' where full_name = 'Kwame Boateng' and is_sample;
  -- Adult participants (18 to 25) manage themselves
  insert into public.participants (account_id, full_name, date_of_birth, is_self, is_sample, created_at)
  select pr.id, pr.full_name, case when pr.full_name = 'Tobi Fashola' then date '2004-08-17' else date '2006-02-11' end, true, true, now() - interval '50 days'
  from public.profiles pr where pr.id = any(adults);

  -- Groups, sessions, enrolments, attendance
  for g in 1..array_length(groups,1) loop
    select id into prog from public.programs where slug = groups[g][1];
    c := gen_random_uuid();
    wd := groups[g][3]::int;
    first_day := (current_date - 56) + ((wd - extract(dow from current_date - 56)::int + 7) % 7);
    insert into public.cohorts (id, program_id, name, starts_on, ends_on, schedule_note, location, open_for_requests, is_sample, created_at)
    values (c, prog, groups[g][2], first_day, first_day + 15 * 7,
            to_char(first_day, 'FMDay') || 's, ' || ltrim(to_char(date '2000-01-01' + groups[g][4]::time, 'HH12:MI am'), '0'),
            groups[g][5], true, true, now() - interval '63 days');
    topics := string_to_array(groups[g][9], '|');
    lead := inst[groups[g][8]::int];
    sess_ids := '{}';
    for k in 0..15 loop
      d := first_day + k * 7;
      second := case when k % 3 = 0 then staff_id else vols[1 + ((g + k) % 2)] end;
      if k = 9 and g = 2 then second := null; end if;  -- one upcoming session still needs a second adult
      s := gen_random_uuid();
      insert into public.sessions (id, cohort_id, starts_at, topic, lead_id, second_adult_id, is_sample, created_at)
      values (s, c, ((d + groups[g][4]::time) at time zone tz), topics[k + 1], lead, second, true, now() - interval '62 days');
      sess_ids := sess_ids || s;
    end loop;

    -- Enrol eligible participants
    for i in 1..array_length(kids,1) loop
      if kid_age[i] between groups[g][6]::int and groups[g][7]::int and (i + g) % 3 <> 0 then
        insert into public.enrolments (participant_id, cohort_id, status, requested_by, decided_by, decided_at, is_sample, created_at)
        select kids[i], c,
               (case when (i + g) % 11 = 0 then 'requested' when (i + g) % 13 = 0 then 'waitlisted' else 'approved' end)::public.enrolment_status,
               pa.account_id,
               case when (i + g) % 11 = 0 then null else staff_id end,
               case when (i + g) % 11 = 0 then null else now() - interval '58 days' end,
               true,
               case when (i + g) % 11 = 0 then now() - ((i % 4) || ' days')::interval else now() - interval '59 days' end
        from public.participants pa where pa.id = kids[i];
      end if;
    end loop;
    if groups[g][6]::int >= 16 then
      insert into public.enrolments (participant_id, cohort_id, status, requested_by, decided_by, decided_at, is_sample, created_at)
      select pa.id, c, 'approved', pa.account_id, staff_id, now() - interval '50 days', true, now() - interval '51 days'
      from public.participants pa where pa.is_self and pa.is_sample;
    end if;

    -- Attendance for past sessions
    for k in 1..array_length(sess_ids,1) loop
      if (select starts_at from public.sessions where id = sess_ids[k]) < now() then
        insert into public.attendance (session_id, participant_id, present, marked_by, marked_at, is_sample)
        select sess_ids[k], e.participant_id, (abs(hashtext(e.participant_id::text || k::text)) % 100) < 87, lead,
               (select starts_at + interval '2 hours' from public.sessions where id = sess_ids[k]), true
        from public.enrolments e where e.cohort_id = c and e.status = 'approved';
      end if;
    end loop;
  end loop;

  -- Instructor weekly activity logs, built from the sessions they led
  insert into public.activity_logs (user_id, week_of, hours, sessions_led, participants_reached, topics, is_sample, created_at)
  select se.lead_id,
         date_trunc('week', se.starts_at at time zone tz)::date as wk,
         round(count(*) * 2.5 + 1.5, 2),
         count(*),
         coalesce(sum((select count(*) from public.attendance a where a.session_id = se.id and a.present)), 0),
         string_agg(se.topic, '; ' order by se.starts_at),
         true,
         max(se.starts_at) + interval '1 day'
  from public.sessions se
  where se.is_sample and se.starts_at < date_trunc('week', now())
  group by se.lead_id, date_trunc('week', se.starts_at at time zone tz)::date;

  -- Volunteer applications at every step
  insert into public.volunteer_applications (user_id, roles, availability, motivation, reference_1, reference_2, stage,
    references_checked, vsc_cleared, vsc_date, training_completed, introductory_ends_on, is_sample, created_at, updated_at)
  values
    (vols[1], '{Program helper,Mentor}', 'Saturday mornings', 'I want to give back to the young people in my community.', 'Rev. James Ade, pastor, 416-555-0101', 'Lisa Grant, manager, 647-555-0102', 'active', true, true, current_date - 80, true, current_date - 20, true, now() - interval '100 days', now() - interval '20 days'),
    (vols[2], '{Technology instructor}', 'Saturdays and one weekday evening', 'I work in IT and want to help teens find a path into tech.', 'Ade Bello, colleague, 416-555-0103', 'Mary Lin, former manager, 647-555-0104', 'active', true, true, current_date - 75, true, current_date - 15, true, now() - interval '95 days', now() - interval '15 days'),
    (vols[3], '{Bible study helper}', 'Sunday evenings', 'Bible study shaped my teenage years.', 'Grace Uche, small group leader, 905-555-0105', 'Tom Reid, teacher, 416-555-0106', 'introductory_period', true, true, current_date - 30, true, current_date + 40, true, now() - interval '45 days', now() - interval '10 days'),
    (vols[4], '{Events and hospitality}', 'Weekends', 'I love hosting and making people feel welcome.', 'Ann Cole, neighbour, 905-555-0107', 'Ben Ola, coach, 647-555-0108', 'vulnerable_sector_check', true, false, null, false, null, true, now() - interval '20 days', now() - interval '6 days'),
    (vols[5], '{Mentor}', 'Two evenings a month', 'A mentor changed my life at sixteen.', 'Kate Moss, professor, 416-555-0109', 'Sam Ojo, friend of the family, 647-555-0110', 'submitted', false, false, null, false, null, true, now() - interval '3 days', now() - interval '3 days');
end $$;

set session_replication_role = origin;

select
  (select count(*) from public.profiles where is_sample) as people,
  (select count(*) from public.participants where is_sample) as participants,
  (select count(*) from public.cohorts where is_sample) as groups,
  (select count(*) from public.sessions where is_sample) as sessions,
  (select count(*) from public.attendance where is_sample) as attendance_marks,
  (select count(*) from public.activity_logs where is_sample) as log_weeks,
  (select count(*) from public.enrolments where is_sample and status = 'requested') as awaiting_decision;
