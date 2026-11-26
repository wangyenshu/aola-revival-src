package mmo.revival.book
{
   import flash.display.DisplayObject;
   import mmo.config.ConfigReader;
   import mmo.interfaces.IShowPanel;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.feedback.IFeedbackService;
   import mmo.interfaces.rmbshoppingmall.IRmbShoppingMall;
   import mmo.interfaces.weeklyfind.IWeeklyFindService;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;
   import mmo.play.scene.SceneManager;
   import mmo.revival.RLog;

   /**
    * REBUILT: the buttons of a 周刊's pages and contents, as the catalogservice copy under the 2013
    * URL takes them (BookService.handleClickByName, the name's parts split by "_", a part being
    * found anywhere in the name), then the ButtonHandlerService for the rest:
    *   btnclose                          closes;
    *   btnclose_<room>[_<log>]           closes and goes to that room (one of this world's);
    *   btnnext, btnback                  turn the page;
    *   btnjumppage_<page>[_<log>]        the page of that index, the cover 0 (BookManagerBase.JumpPage:
    *                                     the issues from 2013 on log the click with the third part);
    *   btnblue, btnhandbook              the 蓝宝石 handbook (book201012), the 商品册 catalog201102;
    *   btnStartWish                      the 投稿信箱 (FeedbackService);
    *   btnfind                           the 周刊找茬 (WeeklyFindService);
    *   btnActivity[_<log>]               the panel the page names (its getPath, getClsName);
    *   btnUserTaskPanel, btnBlueNews[_<log>_<page>], btnPetDictionary, btnRmbShopping, btnChallenge,
    *   btnGameKing, btnDragonPanel, btnBlueGiftbag, btnZodiacPanel   (ButtonShowPaneHandler)
    * btnExUrl (the 百田 site's pages), btnHelloAsk (weekly/helloaskres, not kept) and the links of
    * ButtonLinkUrlHandler (密码保护, 多多卡, 奥币, 反馈: the site's) and the pages' own 密码保护 (btnPassword)
    * do nothing here. Panels whose files
    * this world lacks are not asked for (the loader would wait for them without end).
    */
   public class WeeklyButtons
   {
      /** The files of the panels the pages' btnActivity and the handler open that are in this world. */
      private static const HERE:Array = ["activityres/spacetreasure", "bariconpanels/dragonwizardpanel",
         "bariconpanels/multiweek/ipadminipanel", "bariconpanels/winterbariconpanel", "bariconpanels/zodiacpanel",
         "bariconpanels/hud1115", "bariconpanels/qiqi", "annualpay/annualpay", "pet/petdictionary",
         "challengeroute/challengeroute", "dailyactivity/gamekingpanel"];

      /** True when the name is one of a 周刊's buttons (handled, or known to do nothing here). */
      public static function handle(view:BookView, name:String, page:DisplayObject):Boolean
      {
         var parts:Array = name.split("_");
         if (name == "btnclose")
         {
            view.close();
            return true;
         }
         if (name.indexOf("btnclose") != -1)
         {
            view.close();
            goRoom(String(parts[1] || ""));
            return true;
         }
         if (name.indexOf("btnnext") != -1)
         {
            view.go(view.pageIndex + 1);
            return true;
         }
         if (name.indexOf("btnback") != -1)
         {
            view.go(view.pageIndex - 1);
            return true;
         }
         if (name.indexOf("btnjumppage_") != -1)
         {
            if (parts[1] != null) view.go(int(parts[1]));
            return true;
         }
         if (name.indexOf("btnblue") != -1)
         {
            BookOpener.open("book201012", 0, false);
            return true;
         }
         if (name.indexOf("btnhandbook") != -1)
         {
            BookOpener.open("catalog201102", 0, false);
            return true;
         }
         if (name.indexOf("btnStartWish") != -1)
         {
            ServiceContainer.instance.tryGetService(IFeedbackService, function(s:IFeedbackService, o:Object):void { s.showWeeklyFeedbackPanel("投稿信箱"); });
            return true;
         }
         if (name.indexOf("btnfind") != -1)
         {
            ServiceContainer.instance.tryGetService(IWeeklyFindService, function(s:IWeeklyFindService, o:Object):void { s.showPanel(); });
            return true;
         }
         if (name.indexOf("btnActivity") != -1)
         {
            var path:String = call(page, "getPath"), cls:String = call(page, "getClsName");
            if (path != null && cls != null) panel(path, cls);
            return true;
         }
         if (name.indexOf("btnExUrl") != -1 || name.indexOf("btnHelloAsk") != -1) return true;
         // A page's own 密码保护 button (UserDisplayExtension 71_7, then the site's page): nothing here.
         if (name == "btnPassword") return true;
         switch (String(parts[0]))
         {
            case "btnUserTaskPanel":
               service("TaskPanel");
               return true;
            case "btnBlueNews":
               BookOpener.open("book201012", parts.length >= 3 ? int(parts[2]) : 18, false);
               return true;
            case "btnPetDictionary":
               panel("pet/petdictionary", "mmo.pet.petdictionary.PetDictionary");
               return true;
            case "btnRmbShopping":
               ServiceContainer.instance.tryGetService(IRmbShoppingMall, function(s:IRmbShoppingMall, o:Object):void { s.showRmbShoppingPanel(); });
               return true;
            case "btnChallenge":
               panel("challengeroute/challengeroute", "mmo.challengeroute.MainPanel");
               return true;
            case "btnGameKing":
               panel("dailyactivity/gamekingpanel", "mmo.dailyactivity.game.GameKingPanel");
               return true;
            case "btnDragonPanel":
               // The 年费蓝宝石 panel (the issue's own page opens it from annualpay/annualpay: the later
               // handler's name for it, in bariconpanels/zodiacpanel, is of another year).
               panel("annualpay/annualpay", "mmo.annualpay.AnnualPayPanel");
               return true;
            case "btnBlueGiftbag":
               service("VipGiftBagWeelyService");
               return true;
            case "btnZodiacPanel":
               panel("bariconpanels/zodiacpanel", "mmo.bariconpanels.zodiac.ZodiacMainPanel");
               return true;
            case "btnPasswordProtect":
            case "btnDuoDuoCard":
            case "btnAoCoin":
            case "btnFeedBack":
               return true;
         }
         return false;
      }

      private static function call(page:DisplayObject, fn:String):String
      {
         try
         {
            var f:Function = page != null ? Object(page)[fn] as Function : null;
            return f != null ? String(f.apply(page)) : null;
         }
         catch (e:Error) {}
         return null;
      }

      private static function panel(path:String, cls:String):void
      {
         if (HERE.indexOf(path) == -1)
         {
            RLog.log("weekly: no " + path + " in this world");
            return;
         }
         SimpleCustomLoader.loadSingleResource(path, cls, LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "载入中......", function(p:*):void
         {
            if (p is IShowPanel) IShowPanel(p).showPanel();
         });
      }

      private static function service(name:String):void
      {
         ServiceContainer.instance.tryGetService(name, function(s:*, o:Object):void
         {
            if (s is IShowPanel) IShowPanel(s).showPanel();
         });
      }

      /** The room of a btnclose_<room>, when it is one of this world's (config.xml). */
      private static function goRoom(room:String):void
      {
         if (!room) return;
         try
         {
            if (ConfigReader.instance.xmlDocument..r.(attribute("nm") == room).length() == 0)
            {
               RLog.log("weekly: no room " + room);
               return;
            }
         }
         catch (e:Error)
         {
            return;
         }
         SceneManager.getInstance().loadScene(room);
      }
   }
}
