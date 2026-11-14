package mmo.team
{
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.text.TextField;

   /** team/team's window "XXXXX申请加入队伍，您接受吗？" with 接受 and 拒绝, the asker's head in headmask. */
   public dynamic class ApplyDialogArt extends MovieClip
   {
      public var txttip:TextField;
      public var btnclose:SimpleButton;
      public var dragArea:SimpleButton;
      public var btnaccept:SimpleButton;
      public var btndeny:SimpleButton;
      public var headmask:MovieClip;

      public function ApplyDialogArt()
      {
         super();
      }
   }
}
