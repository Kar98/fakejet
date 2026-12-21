
# Install
Clone the repo then,
`npm install`

If you're using VS Code there is a command in the command pallette that will install the browsers for you. Otherwise if the front end tests are not working try:

`npx playwright install`

`npm init playwright@latest`

# Setup
Anything you need to change will have a TODO next to it. Search via your IDE to see all the areas that need to be updated. Depending on your usecase you may not even need it and can just delete the TODO.

## User setup
You will need to have 2 .env files set up. These are:
- .env
- .env.$env

Where $env is the environment you want to run in (local, dev or sit). If you want to run in dev, then it would be .env.dev
See .env.example for a list of all the environment variables that need to be set for this.

To add extra users, you will need to first add a role in roles.ts. The login feature works by using the name of the Role and then appending _USERNAME or _PASSWORD at the end. So if you wanted to have a user called ADMIN, then you would add to the Roles enum ADMIN. Then in your .env file you would add 2 lines:
```env filename=.env
ADMIN_USERNAME=username
ADMIN_PASSWORD=password
```

Then add the role to the activeRoles array and the framework will automatically attempt to log in from there.

## Log in setup

Because this is a generic template, you will need to set up how your application will log in. There is a dummy login loop set up in the global-setup, under the title *SET_USER_STATE*. If you search for this, you will see where its been implmented. You will need to edit this section with however your application does its login process.

# Environments
`PW_ENV` picks the environment: `local`, `dev` or `sit`.

| PW_ENV | Site |
| --- | --- |
| local | http://localhost:3100 (`npm run dev` in the repo root) |
| dev | Cloud Run, `main` branch |
| sit | Cloud Run, `sit` branch |

The URLs live in `ENVIRONMENTS` in config/global-setup.ts. After the first deploy of DEV or SIT, paste the URL the deploy script prints there. `PW_BASEURL` overrides the URL for one run, for example to point at a different deployment.

Before any test runs, the global setup calls `GET /api/health` on that URL and stops the run if the site can't be reached or says it's a different environment. The first line of the output shows the environment, URL and deployed commit.

Data on DEV and SIT is kept across deploys, so users created there stay. Don't run tests while that environment is being deployed: writes during the switchover can be lost.

# Run
The template will run provided at least 1 user has been defined in the setup section. This will give you an idea about how it's setup.

To run all tests use:
`npx playwright test`

There is a npm script that will run a full regression and output a report. It will skip any test files marked with @debug, @testdata, or @bug
To run this use:
`npm run regression`

## Auth

There are 2 types of auth set for this. One is for storing bearer tokens which is set as a environment variable. The other is the browser storageState which is saved into the directory storage-state/.
The core auth functionality happens in the section labelled CORE_CHECKS. This will first find what users need to be logged in from the activeRoles array. Then if the user is not valid, a log in section will occur which will set the user's details and save that information locally. If a user has not been set in the .env file an error will not occur. Instead a message will be printed stating that the user has not been logged in and the script will continue. This is in case someone wants to run a test and that test does not require that user. Not every user is needed to be populated for the tests to be run.

# Reporting
The default playwright reporting is in place. The standard regression run will have line, and html. You can set the reporting via the command line with --reporter.

If PW_GEN_REPORT_NAME is set, then the json and html playwright filepaths will be placed into the directory /test-reports

# Debugging
In the gitignore a file has been added called tests/debug.spec.ts. This is useful when you want to play around with adding new functions or adding new tests but don't want to accidentally include debug code into the main test repos.

There is a tsconfig.json file in this repo to standardise the code style. To check if all the code is problem free you can run `tsc` to check for errors. If you are getting errors coming from the config files then try `npx tsc` as your global and local versions of tsc may differ.

# Troubleshooting
If there are any questions reach out to the #qa slack group or email Rory at rory.crickmore@kablamo.com.au
