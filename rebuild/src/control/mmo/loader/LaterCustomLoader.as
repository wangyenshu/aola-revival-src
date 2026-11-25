package mmo.loader
{
   import mmo.common.dialog.NewDialog;

   /**
    * REVIVAL. SimpleCustomLoader for the scripts of 天启之心's quests (taskext/task4392, task4401,
    * task4410, uploads of 2017–18), which call its loadSingleResource with the later loader's two
    * more arguments (…, null, new ResDomain(currentDomain)): the January 2013 method takes seven
    * and Flash refuses more. The build points their calls here (tools/abc_rename.py), and the
    * first seven go on.
    *
    * And for panels that open a later panel this world does not have (剑圣太白's 太白挑战 asks the
    * 我要变强 panel of 2014, bariconpanels/iwantchange, how to raise a 亚比's level): those say so
    * instead of waiting for a file that never comes.
    */
   public class LaterCustomLoader
   {
      private static const NOT_HERE:Array = ["bariconpanels/iwantchange/iwantchangepanel"];

      public static function loadSingleResource(... args):void
      {
         if (NOT_HERE.indexOf(String(args[0])) != -1)
         {
            NewDialog.showMessage("这个功能还在修复中哦！");
            return;
         }
         SimpleCustomLoader.loadSingleResource.apply(null, args.slice(0, 7));
      }
   }
}
