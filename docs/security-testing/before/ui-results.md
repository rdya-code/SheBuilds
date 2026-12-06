# Browser test log

Dialogs opened during the whole run: 0

## 01-login-page
Login page as an anonymous visitor.
Page text:
SheBuilds
HomeMarketplaceLogin
Sign In
Create Account
SheBuilds Login
Demo Seller: fatima@shebuilds.com | password123
Demo Customer: zara@shebuilds.com | password123
Email
Password
Show
Login
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 02-protected-page-without-login
Opened /modules/listings without login. Ended at /login.
Page text:
SheBuilds
HomeMarketplaceLogin
Sign In
Create Account
SheBuilds Login
Demo Seller: fatima@shebuilds.com | password123
Demo Customer: zara@shebuilds.com | password123
Email
Password
Show
Login
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 03-empty-login
Submitted the login form empty.
Page text:
SheBuilds
HomeMarketplaceLogin
Sign In
Create Account
SheBuilds Login
Demo Seller: fatima@shebuilds.com | password123
Demo Customer: zara@shebuilds.com | password123
⚠️ Email and password are required.
Email
Password
Show
Login
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 04-sql-injection-login
Signed in with the password ' OR '1'='1.
Page text:
SheBuilds
HomeMarketplaceLogin
Sign In
Create Account
SheBuilds Login
Demo Seller: fatima@shebuilds.com | password123
Demo Customer: zara@shebuilds.com | password123
⚠️ Invalid email or password.
Email
Password
Show
🟡 Moderate (3/6)
A longer password or more variety may improve it.
✅ At least 8 characters
○ At least 12 characters
○ At least 16 characters
○ Contains lowercase letter (a-z)
✅ Contains uppercase letter (A-Z)
✅ Contains a number (0-9)
✅ Contains a symbol (!@#$...)
Login
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 05-repeated-wrong-passwords
Sixth wrong password in a row.
Page text:
SheBuilds
HomeMarketplaceLogin
Sign In
Create Account
SheBuilds Login
Demo Seller: fatima@shebuilds.com | password123
Demo Customer: zara@shebuilds.com | password123
⚠️ Invalid email or password.
Email
Password
Show
🔴 Weak (2/6)
Try using a longer password.
✅ At least 8 characters
○ At least 12 characters
○ At least 16 characters
✅ Contains lowercase letter (a-z)
○ Contains uppercase letter (A-Z)
○ Contains a number (0-9)
✅ Contains a symbol (!@#$...)
Login
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 06-customer-opens-seller-module
Customer opened the Seller-only listing module.
Page text:
SheBuilds
HomeMarketplaceDashboardCreate ListingInquiriesLogout
Create Listing
← Back to Dashboard
⚠️ Access Denied: only Sellers can create listings.
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 07-unsupported-file
Selected program.exe.
Page text:
SheBuilds
HomeMarketplaceDashboardCreate ListingInquiriesLogout
Inquiries & Tracking
Role: Customer
← Back to Dashboard
Request an Inquiry
Listing
-- Select a listing --
Social Media Management (1 Month) ($200) by Ayesha Noor
Artisanal Hand-Woven Tapestry ($60) by Ayesha Noor
Custom UI/UX Design for Startups ($150) by Fatima Khan
Handmade Organic Skincare Set ($35) by Fatima Khan
Message
0 / 300 characters
Reference Attachment (Optional — JPG, JPEG, PNG, PDF, max 2.00 MB)
Unsupported file type (.exe). Only JPG, JPEG, PNG, and PDF files are permitted.
Send Inquiry
My Inquiries
All statuses
New
In Progress
Completed
Showing 3 of 3
Reference	Listing	Seller	Message	Attachment	Status	Action
INQ-103	Custom UI/UX Design for Startups	Fatima Khan	Thank you for the completed design revisions.	—	Completed	—
INQ-102	Custom UI/UX Design for Startups	Fatima Khan	Can we discuss a three-page landing site?	—	In Progress	—
INQ-101	Handmade Organic Skincare Set	Fatima Khan	Do you deliver nationwide?	—	New	Cancel
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 08-oversized-file
Selected a 3 MB PDF.
Page text:
SheBuilds
HomeMarketplaceDashboardCreate ListingInquiriesLogout
Inquiries & Tracking
Role: Customer
← Back to Dashboard
Request an Inquiry
Listing
-- Select a listing --
Social Media Management (1 Month) ($200) by Ayesha Noor
Artisanal Hand-Woven Tapestry ($60) by Ayesha Noor
Custom UI/UX Design for Startups ($150) by Fatima Khan
Handmade Organic Skincare Set ($35) by Fatima Khan
Message
0 / 300 characters
Reference Attachment (Optional — JPG, JPEG, PNG, PDF, max 2.00 MB)
File size (3.00 MB) exceeds maximum allowed limit of 2.00 MB.
Send Inquiry
My Inquiries
All statuses
New
In Progress
Completed
Showing 3 of 3
Reference	Listing	Seller	Message	Attachment	Status	Action
INQ-103	Custom UI/UX Design for Startups	Fatima Khan	Thank you for the completed design revisions.	—	Completed	—
INQ-102	Custom UI/UX Design for Startups	Fatima Khan	Can we discuss a three-page landing site?	—	In Progress	—
INQ-101	Handmade Organic Skincare Set	Fatima Khan	Do you deliver nationwide?	—	New	Cancel
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 09-html-javascript-input
Dialogs opened: 0. Elements created from the input: 0.
Page text:
SheBuilds
HomeMarketplaceDashboardCreate ListingInquiriesLogout
Inquiries & Tracking
Role: Customer
← Back to Dashboard
✅ Inquiry sent to Fatima Khan. Your reference number is INQ-104.
Request an Inquiry
Listing
-- Select a listing --
Social Media Management (1 Month) ($200) by Ayesha Noor
Artisanal Hand-Woven Tapestry ($60) by Ayesha Noor
Custom UI/UX Design for Startups ($150) by Fatima Khan
Handmade Organic Skincare Set ($35) by Fatima Khan
Message
0 / 300 characters
Reference Attachment (Optional — JPG, JPEG, PNG, PDF, max 2.00 MB)
Send Inquiry
My Inquiries
All statuses
New
In Progress
Completed
Showing 4 of 4
Reference	Listing	Seller	Message	Attachment	Status	Action
INQ-104	Handmade Organic Skincare Set	Fatima Khan	<img src=x onerror=alert(1)><script>alert(2)</script>	—	New	Cancel
INQ-103	Custom UI/UX Design for Startups	Fatima Khan	Thank you for the completed design revisions.	—	Completed	—
INQ-102	Custom UI/UX Design for Startups	Fatima Khan	Can we discuss a three-page landing site?	—	In Progress	—
INQ-101	Handmade Organic Skincare Set	Fatima Khan	Do you deliver nationwide?	—	New	Cancel
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 10-browser-storage
Contents of sessionStorage and localStorage.
Page text:
TEST SCRIPT OUTPUT — browser storage after login
shebuilds_token = eyJhbGciOiJIUzI1NiIs...(truncated)
shebuilds_user = {"id":3,"name":"Zara Ahmed","email":"zara@shebuilds.com","role":"Customer","phone":"+92 321 9876543"}
localStorage entries: 0
SheBuilds
HomeMarketplaceDashboardCreate ListingInquiriesLogout
Welcome, Zara Ahmed!
Role: Customer
Logout
Modules
Create Listing (Module 1)Inquiries & Tracking (Module 2)
Customer Portal
Browse MarketplacePost a Listing (Seller only)
My Inquiries (4)
+ New Inquiry (Module 2)
Ref	Item	Seller	Status
INQ-104	Handmade Organic Skincare Set	Fatima Khan	New
INQ-103	Custom UI/UX Design for Startups	Fatima Khan	Completed
INQ-102	Custom UI/UX Design for Startups	Fatima Khan	In Progress
INQ-101	Handmade Organic Skincare Set	Fatima Khan	New
Seller Contact Details (Masked for Privacy)
Fatima Khan: +92 300 *******
Ayesha Noor: +92 333 *******
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 11-token-after-logout
Replay result: 200 {"inquiry":{"id":1,"ref":"INQ-101","listingId":1,"listingTitle":"Handmade Organic Skincare Set","sellerId":1,"seller":"Fatima Khan","customerId":3,"customer":"Zara Ahmed","message":"Do you deliver nationwide?","attachmen
Page text:
TEST SCRIPT OUTPUT — token copied before logout, replayed after logout
GET /api/inquiries/INQ-101
200 {"inquiry":{"id":1,"ref":"INQ-101","listingId":1,"listingTitle":"Handmade Organic Skincare Set","sellerId":1,"seller":"Fatima Khan","customerId":3,"customer":"Zara Ahmed","message":"Do you deliver nationwide?","attachmen
SheBuilds
HomeMarketplaceLogin
Sign In
Create Account
SheBuilds Login
Demo Seller: fatima@shebuilds.com | password123
Demo Customer: zara@shebuilds.com | password123
Email
Password
Show
Login
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 12-dashboard-after-logout
Opened /dashboard after logout. Ended at /login.
Page text:
SheBuilds
HomeMarketplaceLogin
Sign In
Create Account
SheBuilds Login
Demo Seller: fatima@shebuilds.com | password123
Demo Customer: zara@shebuilds.com | password123
Email
Password
Show
Login
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 13-empty-listing-form
Seller submitted the listing form empty.
Page text:
SheBuilds
HomeMarketplaceDashboardCreate ListingInquiriesLogout
Create Listing
Role: Seller
← Back to Dashboard
⚠️ Please fix the highlighted fields and try again.
New Product or Service
Title
Title is required.
Category
-- Select a category --
Products
Services
Please select a category.
Price (USD)
Price is required.
Description
0 / 300 characters
Description is required.
Product / Portfolio File (Optional — JPG, JPEG, PNG, PDF, max 2.00 MB)
Publish Listing
Your Listings (2)
Title	Category	Price	Attachment	Actions
Custom UI/UX Design for Startups	Services	$150	—	EditDelete
Handmade Organic Skincare Set	Products	$35	—	EditDelete
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.

## 14-invalid-listing-values
Negative price and a 400-character description.
Page text:
SheBuilds
HomeMarketplaceDashboardCreate ListingInquiriesLogout
Create Listing
Role: Seller
← Back to Dashboard
⚠️ Please fix the highlighted fields and try again.
New Product or Service
Title
Category
-- Select a category --
Products
Services
Price (USD)
Price must be a positive number.
Description
400 / 300 characters
Description must be 300 characters or fewer.
Product / Portfolio File (Optional — JPG, JPEG, PNG, PDF, max 2.00 MB)
Publish Listing
Your Listings (2)
Title	Category	Price	Attachment	Actions
Custom UI/UX Design for Startups	Services	$150	—	EditDelete
Handmade Organic Skincare Set	Products	$35	—	EditDelete
© 2026 SheBuilds Project — Hareem Hamid (23F-3105) & Radia Shehzad (23F-3099). All rights reserved.
