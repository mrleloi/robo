import { Button } from '@heroui/react';

import TextField from '@/components/features/changePassword/TextField';

const ChangePasswordPage = () => {
  return (
    <div className="max-w-6xl mx-auto grid grid-cols-12 gap-7">
      <form
        action=""
        className="col-span-12 sm:col-span-6 p-5 border border-[rgba(0,0,0,0.125)] rounded-sm"
      >
        <h3 className="text-center text-lg font-semibold">Change Password</h3>
        <hr className="my-3.5 text-gray-300" />

        <div className="space-y-3">
          <TextField type="password" label="Old Password" />
          <TextField type="password" label="New Password" />
          <TextField type="password" label="Confirm New Password" />
        </div>

        <Button
          type="submit"
          // isLoading={isLoading}
          className="bg-primary px-12 py-3 mt-8 uppercase text-xs font-bold hover:bg-primary-darker transition-colors min-w-40 h-[45px] rounded-none text-white"
        >
          Change
        </Button>
      </form>

      <div className="col-span-12 sm:col-span-6 mt-5 pt-20 text-left text-sm">
        - Passwords are case sensitive.
        <br />
        - Passwords must be between 8 to 12 characters in length. <br />
        - Passwords must contain: <br />
        <ul className="pl-10 list-disc">
          <li>a minimum of 1 lower case letter [a-z] and</li>
          <li>a minimum of 1 upper case letter [A-Z] and</li>
          <li>a minimum of 1 numeric character [0-9] and</li>
          <li>{`a minimum of 1 special character: ~\`!@#$%^&*()-_+={}[]|\\;:"<>,./?`}</li>
        </ul>
        - You will be prompted to change your password every 90 days. <br />- The previous password
        can only be recycled upon 6 password change cycles. <br />
      </div>
    </div>
  );
};

export default ChangePasswordPage;
