import { Link } from 'react-router-dom';
import { Shield, Clock, Heart, Users, Home, CheckCircle, ArrowRight, MapPin } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import LocationCard from '../components/LocationCard';
import { locations } from '../data/locations';
import { SITE_URL } from '../lib/constants';
import JsonLd from '../components/JsonLd';
import { buildBreadcrumbSchema, buildItemListSchema } from '../lib/schema';
import { topCitiesByInventory } from '../lib/cityInventory';

const assistedLivingFacilities = locations.filter(f => f.care_types.includes('assisted_living'));

// Real cities with live counts. This grid used to hardcode neighborhood counts
// and link to /locations?area=..., a parameter nothing read.
const topCities = topCitiesByInventory(8);

const AssistedLiving = () => {
  const assistedLivingCommunities = assistedLivingFacilities.slice(0, 6);

  const assistedLivingFeatures = [
    {
      icon: Users,
      title: "Personal Care Assistance",
      description: "Help with dressing, bathing, grooming, and mobility from trained caregivers."
    },
    {
      icon: Clock,
      title: "Medication Management",
      description: "Professional medication reminders and administration by licensed nursing staff."
    },
    {
      icon: Home,
      title: "Housekeeping & Meals",
      description: "Daily housekeeping services and nutritious meals prepared in community dining rooms."
    },
    {
      icon: Shield,
      title: "24/7 Staff Support",
      description: "Round-the-clock access to trained staff for assistance and emergency response."
    },
    {
      icon: Heart,
      title: "Social Activities",
      description: "Engaging programs and activities to maintain social connections and wellness."
    },
    {
      icon: CheckCircle,
      title: "Safe Environment",
      description: "Secure, residential setting designed for comfort, safety, and independence."
    }
  ];

  const choosingTips = [
    {
      title: "Tour Multiple Communities",
      description: "Visit several assisted living facilities to compare environments, staff, and overall atmosphere."
    },
    {
      title: "Ask About Daily Routines",
      description: "Learn about meal times, activities, and how residents spend their typical day."
    },
    {
      title: "Review Care Services",
      description: "Understand what personal care services are included and what may cost extra."
    },
    {
      title: "Consider Location",
      description: "Choose a location convenient for family visits and near medical providers."
    },
    {
      title: "Evaluate Staffing",
      description: "Ask about staff-to-resident ratios and the training background of caregivers."
    },
    {
      title: "Compare Costs",
      description: "Get detailed pricing information including base fees and additional service charges."
    }
  ];

  return (
    <>
      <SEO
        title="Assisted Living in Sacramento — Senior Living Communities & Costs"
        description="Browse assisted living communities across the Sacramento metro. Compare amenities, services, and pricing to find the right fit for your loved one."
        keywords="assisted living sacramento, senior care sacramento, assisted living facilities, sacramento senior living, personal care assistance"
        canonical={`${SITE_URL}/assisted-living`}
      />
      <JsonLd data={buildItemListSchema(assistedLivingFacilities, '/assisted-living')} />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: 'Home', url: '/' },
          { name: 'Assisted Living', url: '/assisted-living' },
        ])}
      />
      
      <Header />
      
      <main>
        {/* Hero Section */}
        <section 
          className="relative h-[70vh] bg-cover bg-center bg-no-repeat overflow-hidden"
          style={{
            backgroundImage: `url('/lovable-uploads/f5286fdb-56ae-48a9-ae6c-a83ab1659741.png')`
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-senior-blue/80 via-senior-blue/70 to-teal-900/60"></div>
          
          <div className="container-custom relative z-10 h-full flex items-center">
            <div className="max-w-3xl text-white animate-fade-in">
              <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
                Assisted Living in the Sacramento Area
              </h1>
              <p className="text-xl md:text-2xl mb-8 text-white/90 leading-relaxed animate-fade-in delay-500">
                Compassionate care and independence — discover trusted assisted living homes near you.
              </p>
              <Link 
                to="/locations"
                className="btn-primary inline-flex items-center group transform hover:scale-105 transition-all duration-300 animate-scale-in delay-700"
              >
                Explore Assisted Living Listings
                <ArrowRight size={20} className="ml-2 group-hover:translate-x-1 transition-transform duration-300" />
              </Link>
            </div>
          </div>
        </section>

        {/* Intro Section */}
        <section className="py-16 bg-white">
          <div className="container-custom">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="animate-slide-up">
                <img 
                  src="/lovable-uploads/235e7547-3d2e-487d-aff1-fe04e3b3fc4f.png"
                  alt="Caring assistance and support in assisted living"
                  className="rounded-2xl shadow-lg w-full h-80 object-cover"
                />
              </div>
              <div className="animate-fade-in delay-300">
                <h2 className="text-4xl font-bold text-senior-slate mb-6">
                  Finding the Right Assisted Living in Sacramento
                </h2>
                <p className="text-lg text-neutral-600 mb-6 leading-relaxed">
                  At Sacramento Assisted Living Directory, we help you explore the most trusted <strong>assisted living Sacramento</strong> has
                  to offer. Whether you're looking for support with daily tasks or a comfortable new place to call home, 
                  our listings make it easy to compare the top <strong>assisted living facilities in Sacramento, CA</strong>.
                </p>
                <p className="text-lg text-neutral-600 leading-relaxed">
                  Search by neighborhood, view detailed services, and find a location that meets your family's unique needs 
                  in areas like <strong>Carmichael</strong>, <strong>Elk Grove</strong>, <strong>Midtown</strong>, and <strong>Natomas</strong>.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* What Does Assisted Living Include Section */}
        <section className="py-16 bg-senior-light">
          <div className="container-custom">
            <div className="text-center mb-12 animate-fade-in">
              <h2 className="text-4xl font-bold text-senior-slate mb-4">What Does Assisted Living Include?</h2>
              <p className="text-xl text-neutral-600 max-w-3xl mx-auto">
                Assisted living provides the perfect balance of independence and support for daily living activities.
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {assistedLivingFeatures.map((feature, index) => (
                <div 
                  key={feature.title}
                  className="bg-white p-8 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-2 animate-slide-up group"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="bg-senior-blue/10 rounded-full w-16 h-16 flex items-center justify-center mb-6 group-hover:bg-senior-blue group-hover:text-white transition-all duration-300">
                    <feature.icon size={32} className="text-senior-blue group-hover:text-white transition-colors duration-300" />
                  </div>
                  <h3 className="text-xl font-bold text-senior-slate mb-4">{feature.title}</h3>
                  <p className="text-neutral-600 leading-relaxed">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Assisted Living Communities */}
        {assistedLivingCommunities.length > 0 && (
          <section className="py-16 bg-white">
            <div className="container-custom">
              <div className="text-center mb-12 animate-fade-in">
                <h2 className="text-4xl font-bold text-senior-slate mb-4">
                  Featured Assisted Living Communities
                </h2>
                <p className="text-xl text-neutral-600">
                  Explore licensed assisted living facilities in the Sacramento area
                </p>
              </div>
              
              <div className="space-y-8">
                {assistedLivingCommunities.map((location, index) => (
                  <div 
                    key={location.id}
                    className="animate-scale-in hover-scale"
                    style={{ animationDelay: `${index * 150}ms` }}
                  >
                    <LocationCard location={location} featured={true} layout="list" />
                  </div>
                ))}
              </div>
              
              <div className="text-center mt-12">
                <Link 
                  to="/locations"
                  className="btn-outline inline-flex items-center group animate-fade-in delay-700"
                >
                  View All Assisted Living Communities
                  <ArrowRight size={18} className="ml-2 group-hover:translate-x-1 transition-transform duration-300" />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Neighborhood Navigation */}
        <section className="py-16 bg-senior-light">
          <div className="container-custom">
            <div className="text-center mb-12 animate-fade-in">
              <h2 className="text-4xl font-bold text-senior-slate mb-4">
                Assisted Living by City
              </h2>
              <p className="text-xl text-neutral-600">
                Compare licensed homes in the Sacramento-area cities with the most listings
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {topCities.map((city, index) => (
                <Link
                  key={city.slug}
                  to={`/assisted-living/${city.slug}`}
                  className="bg-white p-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-2 animate-slide-up group"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <MapPin size={24} className="text-senior-blue group-hover:text-senior-blue/80 transition-colors duration-300" />
                    <span className="bg-senior-blue/10 text-senior-blue px-3 py-1 rounded-full text-sm font-semibold">
                      {city.count} homes
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-senior-slate mb-2 group-hover:text-senior-blue transition-colors duration-300">
                    Assisted Living in {city.name}
                  </h3>
                  <p className="text-neutral-600 text-sm">
                    Compare licensed homes in {city.name}, {city.county} County
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Choosing the Right Facility Section */}
        <section className="py-16 bg-white">
          <div className="container-custom">
            <div className="grid lg:grid-cols-2 gap-12 items-center mb-12">
              <div className="animate-fade-in">
                <h2 className="text-4xl font-bold text-senior-slate mb-4">
                  How to Choose the Right Assisted Living Facility
                </h2>
                <p className="text-xl text-neutral-600">
                  Making the right choice requires careful consideration. Here's what to look for when evaluating assisted living options.
                </p>
              </div>
              <div className="animate-slide-up delay-300">
                <img 
                  src="/lovable-uploads/03afb3bf-6e89-4bca-9323-f10e1e35c60f.png"
                  alt="Professional care assistance in assisted living"
                  className="rounded-2xl shadow-lg w-full h-80 object-cover"
                />
              </div>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {choosingTips.map((tip, index) => (
                <div 
                  key={tip.title}
                  className="bg-senior-light p-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 animate-slide-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-start space-x-4">
                    <div className="bg-senior-blue rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-white font-bold text-sm">{index + 1}</span>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-senior-slate mb-2">{tip.title}</h3>
                      <p className="text-neutral-600 text-sm leading-relaxed">{tip.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Footer */}
        <section className="py-16 bg-gradient-to-br from-senior-blue to-senior-blue/90 text-white">
          <div className="container-custom text-center">
            <div className="animate-fade-in">
              <h2 className="text-4xl font-bold mb-6">
                Find the right assisted living home today
              </h2>
              <p className="text-xl mb-8 text-white/90 max-w-2xl mx-auto">
                Start your search and discover compassionate assisted living options throughout Sacramento.
              </p>
              <Link 
                to="/locations"
                className="bg-white text-senior-blue hover:bg-neutral-100 font-bold py-4 px-8 rounded-lg transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg inline-flex items-center group animate-scale-in delay-300"
              >
                Search Sacramento Assisted Living Listings
                <ArrowRight size={20} className="ml-2 group-hover:translate-x-1 transition-transform duration-300" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      
      <Footer />
    </>
  );
};

export default AssistedLiving;
