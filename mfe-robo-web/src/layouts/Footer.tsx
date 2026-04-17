import { Button, InputGroup, Label, Link, TextField } from '@heroui/react';

import ChevronRight from '@/assets/icons/ChevronRight';
import Facebook from '@/assets/icons/Facebook';
import Mail from '@/assets/icons/Mail';
import MapPin from '@/assets/icons/MapPin';
import Phone from '@/assets/icons/Phone';
import Send from '@/assets/icons/Send';
import bgBubscribe from '@/assets/images/bg-subscribe.png';

const quickLinks = ['Why UTRADE ROBO', 'Insights', 'Methodology', 'Pricing', 'Blog', 'FAQs'];
const bottomLinks = ['About Us', 'Disclaimer', 'Other UOB Kay Hian Sites'];

export default function Footer() {
  return (
    <footer className="w-full bg-bg-gray py-6 lg:py-8 px-4 text-text-light">
      <div className="w-full flex flex-col md:flex-row gap-8 md:gap-6 lg:gap-8 md:justify-between mx-auto">
        {/* Subscribe Section */}
        <div className="w-full md:w-[300px] lg:w-[370px]">
          <div
            className="w-full h-[200px] p-4 rounded-lg md:rounded-none"
            style={{
              backgroundImage: `url(${bgBubscribe})`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'top left',
              backgroundColor: 'var(--color-gray-500)',
              backgroundSize: '100% 70%',
            }}
          >
            <h4 className="pt-4 text-sm lg:text-base text-white-80">
              Subscribe to our newsletters
            </h4>
            <strong className="text-white text-lg lg:text-2xl block mt-1">
              Get the Latest Insights!
            </strong>
            <div className="flex items-end gap-3 lg:gap-4 mt-5 lg:mt-6">
              <TextField className="flex-1">
                <Label className="hidden">Email subscription</Label>
                <InputGroup
                  className={[
                    'h-10 lg:h-12',
                    'bg-transparent shadow-none',
                    'border-0 border-b-2 border-border-white-80',
                    'rounded-none px-0',
                    'data-[hovered]:bg-transparent',
                    'data-[focused]:bg-transparent',
                  ].join(' ')}
                >
                  <InputGroup.Input
                    placeholder="Your email"
                    type="email"
                    className="text-white placeholder:text-white-60 text-sm lg:text-base leading-normal !outline-none focus:!outline-none pb-1"
                  />
                </InputGroup>
              </TextField>
              <Button
                isIconOnly
                className="flex items-center justify-center w-10 h-10 lg:w-[50px] lg:h-[50px] rounded-full bg-white hover:bg-gray-100 transition-colors min-w-0 p-0"
                aria-label="Subscribe"
              >
                <Send size={20} color={'#00c2c3'} />
              </Button>
            </div>
          </div>
        </div>

        {/* Quick Links Section */}
        <div className="w-full md:w-[250px] lg:w-[370px] text-left">
          <div className="mb-3.5">
            <span className="font-bold text-sm lg:text-base text-gray-300">QUICK LINKS</span>
          </div>
          <hr className="border-border-gray" />
          <div className="grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-1 mt-3">
            {quickLinks.map((link) => (
              <Link
                key={link}
                href="#"
                className="flex items-center py-1 text-xs lg:text-sm text-text-light hover:text-primary cursor-pointer transition-colors no-underline"
              >
                <ChevronRight size={14} />
                <span>{link}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Contact Section */}
        <div className="w-full md:w-[280px] lg:w-[370px] text-left">
          <div className="mb-3.5">
            <span className="font-bold text-sm lg:text-base text-gray-300">CONTACT US</span>
          </div>
          <hr className="border-border-gray" />
          <div className="space-y-3 mt-3">
            <div className="flex items-start gap-2.5">
              <MapPin size={20} />
              <span className="text-xs lg:text-sm">
                83 Clemenceau Avenue #10-01 UE Square Singapore 239920
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <Phone size={18} />
              <span className="text-xs lg:text-sm">+65 6536 9338</span>
            </div>

            <div className="flex items-center gap-2.5">
              <Mail size={18} />
              <span className="text-xs lg:text-sm">contact@utrade.com.sg</span>
            </div>

            <div className="flex items-center gap-2.5">
              <Facebook size={20} />
              <span className="text-xs lg:text-sm">SG UTRADE</span>
            </div>

            <div className="flex flex-wrap items-center gap-1 pt-3">
              {bottomLinks.map((link) => (
                <Link
                  key={link}
                  href="#"
                  className="flex items-center text-text-light hover:text-primary cursor-pointer transition-colors text-xs lg:text-sm no-underline"
                >
                  <ChevronRight size={12} />
                  <span className="whitespace-nowrap">{link}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="text-left mt-6 lg:mt-8 text-xs lg:text-sm mx-auto">
        <div className="flex flex-col md:flex-row md:gap-1.5">
          <span>&copy; 2019 UOB Kay Hian Pte Ltd. All rights reserved.</span>
          <span className="mt-1 md:mt-0">Company Registration Number 197000447W</span>
        </div>
      </div>
    </footer>
  );
}
