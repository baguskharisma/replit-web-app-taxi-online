import { ArrowLeft, User, Settings, HelpCircle, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

export default function Profile() {
  const [, setLocation] = useLocation();

  const menuItems = [
    { icon: User, label: "Edit Profile", action: () => {} },
    { icon: Settings, label: "Settings", action: () => {} },
    { icon: HelpCircle, label: "Help & Support", action: () => {} },
    { icon: LogOut, label: "Sign Out", action: () => {} },
  ];

  return (
    <div className="min-h-screen bg-white" data-testid="profile-page">
      <div className="p-4">
        <div className="flex items-center mb-6">
          <Button 
            variant="outline" 
            size="icon" 
            className="rounded-full bg-uber-bg border-0 mr-4"
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-4 w-4 text-uber-text" />
          </Button>
          <h2 className="text-lg font-semibold text-uber-text" data-testid="text-page-title">
            Profile
          </h2>
        </div>

        {/* Profile Info */}
        <div className="bg-uber-bg rounded-xl p-6 mb-6 text-center" data-testid="profile-info">
          <div className="w-20 h-20 bg-uber-black rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="h-10 w-10 text-white" />
          </div>
          <h3 className="text-xl font-semibold text-uber-text mb-1" data-testid="text-username">
            Guest User
          </h3>
          <p className="text-gray-500 text-sm" data-testid="text-user-email">
            guest@taxigo.com
          </p>
        </div>

        {/* Menu Items */}
        <div className="space-y-2" data-testid="menu-items">
          {menuItems.map((item, index) => (
            <Button
              key={index}
              variant="ghost"
              className="w-full justify-start p-4 h-auto text-left"
              onClick={item.action}
              data-testid={`button-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <item.icon className="h-5 w-5 mr-4 text-uber-text" />
              <span className="text-uber-text font-medium">{item.label}</span>
            </Button>
          ))}
        </div>

        {/* App Info */}
        <div className="mt-8 text-center" data-testid="app-info">
          <p className="text-gray-400 text-sm">TaxiGo v1.0.0</p>
          <p className="text-gray-400 text-xs mt-1">Made with ❤️ in Indonesia</p>
        </div>
      </div>
    </div>
  );
}
