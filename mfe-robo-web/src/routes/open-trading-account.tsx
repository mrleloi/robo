import React, { useEffect, useState } from 'react';

import { Button, Link } from '@heroui/react';

import ChevronDown from '@/assets/icons/ChevronDown';
import ChevronUp from '@/assets/icons/ChevronUp';
import { Clock } from '@/assets/icons/Clock';
import Facebook from '@/assets/icons/Facebook';
import { HomeIcon } from '@/assets/icons/HomeIcon';
import Lock from '@/assets/icons/Lock';
import Mail from '@/assets/icons/Mail';
import MapPin from '@/assets/icons/MapPin';
import { MenuIcon } from '@/assets/icons/MenuIcon';
import Phone from '@/assets/icons/Phone';
import logo from '@/assets/images/logo1.png';
import LSE from '@/assets/images/sgu_reuterslogoblack.gif';

interface NavSubItem {
  name: string;
  href: string;
}

interface NavItem {
  name: string;
  href?: string;
  icon?: React.ReactNode;
  color?: string;
  sub?: NavSubItem[];
}

const OpenTradingAccount: React.FC = () => {
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleDropdown = (menu: string) => {
    setActiveDropdown((prev) => (prev === menu ? null : menu));
  };

  const navLinks: NavItem[] = [
    { name: '', icon: <HomeIcon size={18} />, href: 'https://www.utrade.com.sg' },
    { name: 'WHY UTRADE', href: 'https://www.utrade.com.sg/home/Why-UTrade.html' },
    {
      name: 'PRODUCTS',
      sub: [
        { name: 'Bonds', href: 'https://www.utrade.com.sg/home/prod-Bonds.html' },
        {
          name: 'Contracts For Difference (CFD Equities & ETFs)',
          href: 'https://www.utrade.com.sg/home/prod-CFD.html',
        },
        {
          name: 'Contracts For Difference (CFD Indices)',
          href: 'https://www.utrade.com.sg/home/prod-CFD-Indices.html',
        },
        {
          name: 'Daily Leverage Certificates (DLCs)',
          href: 'https://www.utrade.com.sg/home/prod-DLC.html',
        },
        { name: 'Equities', href: 'https://www.utrade.com.sg/home/prod-Equity.html' },
        {
          name: 'Exchange Traded Funds (ETFs)',
          href: 'https://www.utrade.com.sg/home/prod-ETF.html',
        },
        {
          name: 'Leveraged Foreign Exchange (LFX)',
          href: 'https://www.utrade.com.sg/home/prod-LFX.html',
        },
        { name: 'Margin Trading', href: 'https://www.utrade.com.sg/home/prod-Margin.html' },
        { name: 'Robo Advisory', href: 'https://www.utrade.com.sg/home/prod-Robo.html' },
        { name: 'SPACs', href: 'https://www.sgx.com/research-education/securities-products#SPACs' },
        { name: 'Structured Certificates', href: 'https://www.utrade.com.sg/home/prod-SC.html' },
        { name: 'Structured Products', href: 'https://www.utrade.com.sg/home/prod-SP.html' },
        { name: 'Unit Trusts', href: 'https://www.utrade.com.sg/home/prod-UT.html' },
      ],
    },
    {
      name: 'PLATFORMS',
      sub: [
        { name: 'UTRADE Platforms', href: 'https://www.utrade.com.sg/home/platform-UTRADE.html' },
        { name: 'CFD Platforms', href: 'https://www.utrade.com.sg/home/platform-CFD.html' },
        { name: 'FX Platforms', href: 'https://www.utrade.com.sg/home/platform-LFX.html' },
      ],
    },
    {
      name: 'TOOLS',
      sub: [
        { name: 'ChartGenie', href: 'https://www.utrade.com.sg/home/tools-ChartGenie.html' },
        { name: 'ShareXplorer', href: 'https://www.utrade.com.sg/home/tools-ShareXplorer.html' },
        { name: 'Stock Alerts', href: 'https://www.utrade.com.sg/home/tools-StockAlert.html' },
        { name: 'StockScreener', href: 'https://www.utrade.com.sg/home/tools-StockScreener.html' },
        { name: 'TechAnalyzer', href: 'https://www.utrade.com.sg/home/tools-TechAnalyzer.html' },
      ],
    },
    { name: 'RESEARCH', href: 'https://www.utrade.com.sg/home/Research.html' },
    { name: 'SEMINARS', href: 'https://sg.uobkayhian.com/login/Seminars.html' },
    { name: 'PROMOTIONS', href: 'https://www.utrade.com.sg/home/Promotions.html' },
    { name: 'CONTACT US', href: 'https://sg.uobkayhian.com/login/Contacts.html' },
    { name: 'FAQ', href: 'https://www.utrade.com.sg/home/Faq.html' },
  ];

  return (
    <div className="w-screen min-h-screen bg-white overflow-x-hidden">
      <div className="w-full">
        <div className="bg-gray text-secondary">
          {/* Top Bar - Hidden on mobile */}
          <div className="hidden lg:block bg-secondary text-white text-xs">
            <div className="container mx-auto px-4 flex justify-between items-center h-10 max-w-5xl">
              {/* Left side - Contact info */}
              <div className="flex items-center gap-6">
                <Link
                  href="tel:65-6536-9338"
                  className="text-white hover:text-gray-300 flex items-center gap-1 no-underline text-xs"
                >
                  <Phone size={14} />
                  <span>+65 6536 9338</span>
                </Link>
                <Link
                  href="mailto:contact@utrade.com.sg"
                  className="text-white hover:text-gray-300 flex items-center gap-1 no-underline text-xs"
                >
                  <Mail size={14} />
                  <span>contact@utrade.com.sg</span>
                </Link>
              </div>

              {/* Right side - Location, Login, Open Account */}
              <div className="flex items-center gap-3 h-full">
                {/* Location Dropdown */}
                <nav
                  aria-label="Location selector"
                  className="relative h-full"
                  onMouseEnter={() => setIsLocationOpen(true)}
                  onMouseLeave={() => setIsLocationOpen(false)}
                >
                  <button
                    className="flex items-center gap-1 text-white px-3 py-1 text-sm font-medium transition-colors h-full"
                    aria-haspopup="true"
                    aria-expanded={isLocationOpen}
                    onFocus={() => setIsLocationOpen(true)}
                    onBlur={() => setIsLocationOpen(false)}
                  >
                    <span>You are in</span>
                    <strong className="ml-1">UTRADE SINGAPORE</strong>
                    <ChevronDown size={12} />
                  </button>

                  {isLocationOpen && (
                    <ul className="absolute top-full right-0 z-20 bg-white text-black shadow-lg py-1 text-xs min-w-full whitespace-nowrap">
                      <li>
                        <Link
                          href="https://www.utrade.com.hk/"
                          className="block px-3 py-2 hover:bg-gray-100 text-secondary no-underline"
                        >
                          UTRADE HONG KONG
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="https://www.utrade.co.id/id/Default.aspx"
                          className="block px-3 py-2 hover:bg-gray-100 text-secondary no-underline"
                        >
                          UTRADE INDONESIA
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="https://www.utrade.com.my/"
                          className="block px-3 py-2 hover:bg-gray-100 text-secondary no-underline"
                        >
                          UTRADE MALAYSIA
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="https://www.utrade.co.th/"
                          className="block px-3 py-2 hover:bg-gray-100 text-secondary no-underline"
                        >
                          UTRADE THAILAND
                        </Link>
                      </li>
                    </ul>
                  )}
                </nav>

                {/* Login Dropdown */}
                <nav
                  aria-label="Login options"
                  className="relative h-full"
                  onMouseEnter={() => setIsLoginOpen(true)}
                  onMouseLeave={() => setIsLoginOpen(false)}
                >
                  <button
                    className="flex items-center bg-primary text-white px-7 py-1 text-sm hover:bg-gray-700 transition-colors h-full"
                    aria-haspopup="true"
                    aria-expanded={isLoginOpen}
                    onFocus={() => setIsLoginOpen(true)}
                    onBlur={() => setIsLoginOpen(false)}
                  >
                    Login
                    <ChevronDown size={12} />
                  </button>

                  {isLoginOpen && (
                    <ul className="absolute top-full right-0 z-20 bg-white text-black shadow-lg py-1 text-xs min-w-full whitespace-nowrap">
                      <li>
                        <Link
                          href="https://sg.uobkayhian.com/login/nlogin_index.jsp"
                          target="_top"
                          className="block px-3 py-2 hover:bg-gray-100 text-secondary no-underline"
                        >
                          Equities
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="https://www.utradedelta.com/"
                          target="_top"
                          className="block px-3 py-2 hover:bg-gray-100 text-secondary no-underline"
                        >
                          CFDs
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="https://www.utraderobo.com/robo/login"
                          target="_top"
                          className="block px-3 py-2 hover:bg-gray-100 text-secondary no-underline"
                        >
                          Robo Advisory
                        </Link>
                      </li>
                    </ul>
                  )}
                </nav>

                {/* Open An Account Button */}
                <Button
                  onPress={() => window.open('open-trading-account', '_top')}
                  className="bg-primary text-white px-3 py-1 text-sm hover:bg-red-700 transition-colors h-full"
                >
                  Open An Account
                </Button>
              </div>
            </div>
          </div>

          {/* Main Navigation */}
          <nav className="bg-white border-[#38374C] shadow-sm">
            <div className="container mx-auto px-4 py-2 lg:py-2 max-w-6xl">
              <div className="flex items-center justify-between">
                {/* Logo */}
                <Link href="https://www.utrade.com.sg" target="_top" rel="noopener noreferrer">
                  <img src={logo} alt="UOB Kay Hian" className="h-8 lg:h-12 w-auto" />
                </Link>

                {/* Mobile toggle */}
                <Button
                  className="lg:hidden text-secondary p-2 bg-transparent border-none"
                  onPress={() => setMenuOpen(!menuOpen)}
                >
                  <MenuIcon size={24} />
                </Button>

                {/* Desktop Navigation - Menu Items Only */}
                <ul className="hidden lg:flex items-center">
                  {navLinks.map((item) => (
                    <li
                      key={item.name}
                      className="relative"
                      onMouseEnter={() => item.sub && setActiveDropdown(item.name)}
                      onMouseLeave={() => setActiveDropdown(null)}
                    >
                      <Link
                        href={item.href || '#'}
                        target="_top"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 py-4 px-2.5 text-secondary hover:text-primary font-bold text-sm transition-colors no-underline"
                      >
                        {item.icon && <span className="text-lg">{item.icon}</span>}
                        {item.name}
                      </Link>

                      {/* Dropdown menu */}
                      {item.sub && activeDropdown === item.name && (
                        <ul className="absolute left-0 top-full bg-white shadow-lg border border-gray-200 py-2 w-64 z-50">
                          {item.sub.map((subItem) => (
                            <li key={subItem.name}>
                              <Link
                                href={subItem.href}
                                target="_top"
                                rel="noopener noreferrer"
                                className="block px-4 py-2 hover:bg-gray-100 text-secondary text-sm no-underline"
                              >
                                {subItem.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </nav>

          {/* Mobile Menu - Outside nav */}
          {menuOpen && (
            <div className="lg:hidden w-full bg-dark-menu shadow-lg animate-slideDown text-left">
              <ul className="py-0 max-h-[70vh] overflow-y-auto">
                {/* Home Icon */}
                <li className="border-b border-gray-700">
                  <Link
                    href="https://www.utrade.com.sg"
                    target="_top"
                    rel="noopener noreferrer"
                    className="flex items-center px-4 py-3 text-white hover:bg-gray-800 transition-colors no-underline"
                  >
                    <HomeIcon size={18} />
                  </Link>
                </li>

                {/* Login - Red background */}
                <li className="bg-dark-menu border-b border-gray-700">
                  <Button
                    onPress={() => toggleDropdown('LOGIN')}
                    className="flex items-center justify-between w-full px-4 py-3 text-white font-medium transition-colors bg-transparent border-none"
                  >
                    <div className="flex items-center gap-2">
                      <Lock size={22} fill="#a02f28" color="#1a1a1a" />
                      <span>LOGIN</span>
                    </div>
                    <span
                      className={`transform transition-transform duration-300 ${activeDropdown === 'LOGIN' ? 'rotate-180' : ''}`}
                    >
                      <ChevronDown size={14} />
                    </span>
                  </Button>
                  {activeDropdown === 'LOGIN' && (
                    <ul className="bg-[#a02f28] animate-slideDown">
                      <li>
                        <Link
                          href="https://sg.uobkayhian.com/login/nlogin_index.jsp"
                          target="_top"
                          className="block px-8 py-2 text-sm text-white hover:bg-[#8a2823] transition-colors border-b border-gray-200 no-underline"
                        >
                          Equities
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="https://www.utradedelta.com/"
                          target="_top"
                          className="block px-8 py-2 text-sm text-white hover:bg-[#8a2823] transition-colors border-b border-gray-200 no-underline"
                        >
                          CFDs
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="https://www.utraderobo.com/robo/login"
                          target="_top"
                          className="block px-8 py-2 text-sm text-white hover:bg-[#8a2823] transition-colors no-underline"
                        >
                          Robo Advisory
                        </Link>
                      </li>
                    </ul>
                  )}
                </li>

                {/* Open An Account */}
                <li className="border-b border-gray-700">
                  <Link
                    href="open-trading-account"
                    target="_top"
                    className="block px-4 py-3 text-white hover:bg-gray-800 transition-colors no-underline"
                  >
                    Open An Account
                  </Link>
                </li>

                {/* Other menu items */}
                {navLinks.slice(1).map((item) => (
                  <li key={item.name} className="border-b border-gray-700">
                    {item.sub ? (
                      <>
                        <Button
                          onPress={() => toggleDropdown(item.name)}
                          className="flex items-center justify-between w-full px-4 py-3 text-white hover:bg-gray-800 transition-colors bg-transparent border-none"
                        >
                          <span>{item.name}</span>
                          <span
                            className={`transform transition-transform duration-300 ${activeDropdown === item.name ? 'rotate-180' : ''}`}
                          >
                            <ChevronDown size={14} />
                          </span>
                        </Button>
                        {activeDropdown === item.name && (
                          <ul className="bg-[#2a2a2a] animate-slideDown">
                            {item.sub.map((subItem) => (
                              <li key={subItem.name}>
                                <Link
                                  href={subItem.href}
                                  target="_top"
                                  rel="noopener noreferrer"
                                  className="block px-8 py-2.5 text-sm text-gray-300 hover:bg-gray-800 border-b border-gray-700 transition-colors no-underline"
                                >
                                  {subItem.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    ) : (
                      <Link
                        href={item.href ?? '#'}
                        target="_top"
                        rel="noopener noreferrer"
                        className="block px-4 py-3 text-white hover:bg-gray-800 transition-colors no-underline"
                      >
                        {item.name}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Main Content */}
          <section className="py-8 lg:py-30 px-4">
            <div className="container mx-auto max-w-6xl">
              <div className="mb-8 lg:mb-12">
                <h2 className="text-2xl lg:text-[38px] text-black font-semibold text-left lg:pl-4">
                  Apply for a Brokerage Account
                </h2>
                <p className="text-sm lg:text-[16px] text-black lg:pl-4 text-left mt-2">
                  Open a trading account with Singapore&apos;s largest stockbroker today!
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
                {/* Card 1 - Instant Account Opening */}
                <div className="bg-white text-black border border-[#40485670] rounded-lg shadow-md p-6 lg:p-8 flex flex-col justify-between min-h-[500px] lg:min-h-[580px] text-left">
                  <div>
                    <h3 className="text-lg lg:text-[20px] font-bold mb-3 lg:mb-4">
                      Instant Account Opening
                    </h3>
                    <p className="text-sm lg:text-[14px] mb-3 lg:mb-4">
                      Apply using MyInfo, open account within minutes.
                    </p>
                    <p className="text-base lg:text-[18px] font-bold mb-3 lg:mb-4">UTRADE X</p>
                    <p className="text-base lg:text-[17px] font-bold mb-2 lg:mb-3">Features:</p>
                    <ul className="list-disc pl-5 space-y-1.5 lg:space-y-2 text-sm lg:text-[14px] mb-6 lg:mb-8">
                      <li>Cash Upfront Account (No linkage to CDP, CPFIS or SRS)</li>
                      <li>Trade in SG, US, HK markets and more</li>
                      <li>Trade in Securities and Unit Trust</li>
                      <li>Shares are held with UOB Kay Hian (Custodian charges applies)</li>
                    </ul>
                  </div>
                  <div className="text-center mt-auto">
                    <Link
                      href="https://utradexaccountopening.uobkayhian.com/uob-kh/back-office/onboarding/application-new"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center bg-[#e74c3c] text-white! font-medium text-sm lg:text-[14px] py-2.5 px-8 lg:px-5 rounded hover:bg-[#c0392b] transition-colors w-full lg:w-auto no-underline"
                      style={{ color: 'white' }}
                    >
                      Apply now
                    </Link>
                  </div>
                </div>

                {/* Card 2 - Standard Account Opening */}
                <div className="bg-white text-black border border-[#40485670] rounded-lg shadow-md p-6 lg:p-8 flex flex-col justify-between min-h-[500px] lg:min-h-[580px] text-left">
                  <div>
                    <h3 className="text-lg lg:text-[20px] font-bold mb-3 lg:mb-4">
                      Account Opening
                    </h3>
                    <p className="text-sm lg:text-[14px] mb-4 lg:mb-6">
                      Processing time: 3 – 5 business days
                    </p>

                    <p className="text-base lg:text-[17px] font-bold mb-2 lg:mb-3">
                      Securities and Unit Trust Trading
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 lg:space-y-2 text-sm lg:text-[14px] mb-4 lg:mb-6">
                      <li>
                        Individual Securities Trading Account (Can be linked to your CDP, CPFIS or
                        SRS)
                      </li>
                      <li>
                        UTRADE X - Cash Upfront Account (No linkage to CDP, CPFIS or SRS;
                        Maintenance Fee / Custodian charges applies)
                      </li>
                    </ul>

                    <p className="text-base lg:text-[17px] font-bold mb-2 lg:mb-3">
                      Other Accounts
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 lg:space-y-2 text-sm lg:text-[14px] mb-6 lg:mb-8">
                      <li>
                        UTRADE Delta (For trading CFDs (Equities, Indices) and Leveraged Products
                        (FX, Commodities))
                      </li>
                      <li>
                        MT4 Account (For trading Leveraged FX, Commodities and CFDs on Indices)
                      </li>
                      <li>
                        UTRADE ROBO (Automated investment portfolios tailored to your portfolio
                        strategy)
                      </li>
                    </ul>
                  </div>
                  <div className="text-center mt-auto">
                    <Link
                      href="https://accountopening.uobkayhian.com/orbeon/fr/uobaccountopening/uobaccountopening/new"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center bg-[#e74c3c] text-white! font-medium text-sm lg:text-[14px] py-2.5 px-8 lg:px-5 rounded hover:bg-[#c0392b] transition-colors w-full lg:w-auto no-underline"
                      style={{ color: 'white' }}
                    >
                      Apply now
                    </Link>
                  </div>
                </div>
              </div>

              <hr className="my-6 lg:my-8 border-t border-[#00F] border-1" />
            </div>
          </section>

          {/* Footer */}
          <footer className="bg-[#2f383d] text-white py-4 border-t-[3px] border-[#c33b32]">
            <div className="container mx-auto px-4 max-w-6xl">
              <div className="grid md:grid-cols-4 gap-6">
                {/* Disclaimer */}
                <div className="md:col-span-3 text-left">
                  <h3 className="text-[14px] font-bold mb-4">Disclaimer</h3>
                  <p className="text-[10px] leading-3 mb-3">
                    Whilst care and effort has been taken to ensure the accuracy of the information
                    provided herein, UOB Kay Hian Pte Ltd does not warrant the information expressed
                    or implied is absolutely true, correct, timely or fit for any particular purpose
                    or use. We are not liable for any loss or damage arising from the use of this
                    information. Use of this site may involve the electronic transmission of
                    financial information. Using this site is consent to such transmission of this
                    information; such consent is effective at all times when using this site. UOB
                    Kay Hian Pte Ltd utilizes Secure Socket Layer (SSL) encryption as a security
                    standard. UOB Kay Hian Internet Trading constitutes agreement of the Terms and
                    Conditions Governing Internet Trading. Please read it carefully before you
                    invest. Certain information displayed on this site are links from public domain
                    sites. If we have in any way violated any copyrights and other proprietary
                    rights, kindly inform us immediately and we will remove the indicated content
                    from this website.
                  </p>
                  <p className="text-[10px] leading-3 mt-3">
                    This site is not directed at residents of the United States and countries
                    belonging to the European Economic Area and is not intended for distribution to,
                    or use by any person in any country or jurisdiction where such distribution or
                    use would be contrary to local law or regulation.
                  </p>
                </div>

                {/* Contact Info */}
                <div className="flex flex-col text-left">
                  <h3 className="text-[14px] font-bold mb-4">
                    <Link href="/contact" className="hover:underline no-underline text-white">
                      Contact Us
                    </Link>
                    {' | '}
                    <Link href="/about" className="hover:underline no-underline text-white">
                      About Us
                    </Link>
                    {' | '}
                    <Link href="/careers" className="hover:underline no-underline text-white">
                      Careers
                    </Link>
                  </h3>
                  <ul className="space-y-2.5 text-[12px]">
                    <li className="flex items-start gap-2">
                      <MapPin size={14} />
                      <span>83 Clemenceau Avenue #10-01 UE Square Singapore 239920</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Clock size={14} />
                      <span>Mon to Fri - 8:30am to 5:30pm</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Phone size={14} />
                      <Link href="tel:65-6536-9338" className="text-primary no-underline">
                        (65) 6536 9338
                      </Link>
                    </li>
                    <li className="flex items-center gap-2">
                      <Mail size={14} />
                      <Link
                        href="mailto:contact@utrade.com.sg"
                        className="text-primary no-underline"
                      >
                        contact@utrade.com.sg
                      </Link>
                    </li>
                    <li className="flex items-center gap-2">
                      <Facebook size={14} />
                      <Link
                        href="https://www.facebook.com/UOBKayHian.sg"
                        className="text-primary no-underline"
                      >
                        UTRADE Singapore
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </footer>

          {/* Footer Bottom */}
          <div className="bg-[#161a1d] text-[#8c8c8c] py-2.5 px-4 text-center">
            <div className="container mx-auto">
              <p className="text-[12px]">
                <Link href="/terms" className="text-primary no-underline">
                  Terms & Conditions
                </Link>
                {' | '}
                <Link href="/privacy" className="text-primary no-underline">
                  Privacy Policy
                </Link>
                {' | '}
                Copyright ©2018 UOB Kay Hian Pte Ltd. All rights reserved. Company Registration
                number 197000447W. Market data and news provided by{' '}
                <img src={LSE} alt="LSE Logo" className="inline-block h-4" />.
              </p>
            </div>
          </div>

          {/* Scroll to Top */}
          {showScrollTop && (
            <Button
              onPress={scrollToTop}
              className="fixed bottom-10 right-8 w-10 h-10 bg-[#999999] opacity-90 text-white flex items-center justify-center hover:opacity-100 transition-opacity z-50 rounded min-w-0 p-0"
              aria-label="Scroll to top"
            >
              <ChevronUp size={20} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default OpenTradingAccount;
