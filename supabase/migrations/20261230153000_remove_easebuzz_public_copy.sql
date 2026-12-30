-- Public copy: bank transfer only (no online payment provider wording).
update public.site_pages
set body = $privacy$
This policy explains in plain language how The SOVEREIGN Summit website handles your information. It is an event notice and not legal advice.

We collect the details needed to register you, track your payment status, answer your questions, and run the conference. That may include your name, email, mobile number, club, designation, district or zone, dietary preference, accommodation preference, and an emergency contact, where those details are asked for.

Payment card numbers, CVVs, and UPI PINs are never stored on this website. Registration fees are paid by bank transfer to the district account shown on the registration form. We keep the payment reference, amount, screenshot, and status so we can match your payment to your registration.

Your information is visible to you and to members of the organising team who need it to do their work. It is not sold. We keep it for conference administration, financial records, and any period the district’s record-keeping practice requires.

Messages sent through the contact or sponsorship forms are stored so the organising committee can reply. Please do not send identity documents or passwords through those forms.

To correct your details, or to ask what we hold about your registration, use the contact form or the delegate portal once you are signed in. A public contact email will be shown here once it is available.
$privacy$
where slug = 'privacy';

update public.site_pages
set body = $terms$
By registering for The SOVEREIGN Summit you agree to these terms, the privacy policy, the refund and cancellation policy, and the event guidelines in force when you pay. The version you accept is saved with your registration.

Registration is offered in slabs. You pay the price of the slab that applies when your registration is created. If a slab changes later, a payment you have already completed is not affected.

Your place is confirmed once your bank-transfer payment has been verified by our finance team. A message on your screen or in your banking app is not a confirmation on its own.

The venue, programme, speakers, and meal plan may change until they are announced. The conference takes place on 13–14 February 2027 as a two-day, one-night residential event, subject to the final venue.

The organising committee may cancel or postpone the conference if circumstances require it. If that happens, the refund policy in force when you registered, and any later notice from the committee, will explain next steps.

These terms are an event notice written for delegates. They are not legal advice.
$terms$
where slug = 'terms';

update public.site_pages
set body = $refunds$
If you can no longer attend, you can ask to cancel from the delegate portal or through the conference contact channel. We will record your request. A cancellation request does not by itself guarantee a refund.

Our finance team reviews every refund request. Bank-transfer payments are settled by the finance team, with a written reason on record. A payment is marked as refunded only once the finance team records the settlement.

The organising committee has not yet announced a fixed refund percentage or a cancellation cutoff date, so no automatic refund amount is promised for now. When a schedule is announced, it will replace this paragraph and carry a new policy version.

If a payment is started but not completed, we may release the place so that it is not held indefinitely. An abandoned or failed checkout does not create a confirmed registration.

This policy is an event notice and not legal advice.
$refunds$
where slug = 'refunds';

update public.faqs
set answer = 'Pay by online transfer to the Rotaract District 3131 account shown on the registration form, then upload a screenshot of the payment. Card numbers and UPI PINs are never stored on this website. A screenshot on its own does not confirm your seat. Our finance team verifies the payment first.'
where answer ilike '%easebuzz%'
   or answer ilike '%payment provider%'
   or question ilike 'How is payment collected%';
