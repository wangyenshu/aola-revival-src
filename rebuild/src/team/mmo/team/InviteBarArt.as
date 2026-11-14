package mmo.team
{
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.text.TextField;

   /** team/team's bar "你正在邀请 … 进行组队" with its 30 seconds. */
   public dynamic class InviteBarArt extends MovieClip
   {
      public var progress:MovieClip;
      public var close:SimpleButton;
      public var txt:TextField;
      public var progresstime:TextField;

      public function InviteBarArt()
      {
         super();
      }
   }
}
